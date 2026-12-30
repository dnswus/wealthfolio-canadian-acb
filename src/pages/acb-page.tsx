import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AddonContext } from "@wealthfolio/addon-sdk";
import {
  Alert, AlertDescription, AlertTitle, Button, Page, PageContent, PageHeader, Skeleton,
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@wealthfolio/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { calculate } from "../engine/engine";
import { type Config, suggestGroups } from "../config";
import { engineInput, loadConfig, loadData, saveConfig } from "../data";
import { ChecksTab } from "./checks-tab";
import { PositionsTab } from "./positions-tab";
import { PresaleTab } from "./presale-tab";
import { SalesTab } from "./sales-tab";
import { SetupTab } from "./setup-tab";
import { SlipsTab } from "./slips-tab";
import { T1135Tab } from "./t1135-tab";

/** On a phone the tabs scroll sideways instead of squeezing together. */
const KEEP = { flex: "0 0 auto" } as const;

export default function AcbPage({ ctx }: { ctx: AddonContext }) {
  const client = useQueryClient();
  const [tab, setTab] = useState<string | null>(null);
  const config = useQuery({ queryKey: ["canadian-acb", "config"], queryFn: () => loadConfig(ctx.api) });
  const data = useQuery({ queryKey: ["canadian-acb", "data"], queryFn: () => loadData(ctx.api), staleTime: 60_000 });
  const input = useMemo(
    () => (data.data && config.data ? engineInput(data.data, config.data) : null),
    [data.data, config.data],
  );
  const result = useMemo(() => (input ? calculate(input) : null), [input]);

  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tab) top.current?.scrollIntoView({ block: "end" });
  }, [tab]);

  const save = async (next: Config) => {
    await saveConfig(ctx.api, next);
    client.setQueryData(["canadian-acb", "config"], next);
  };

  const problem = config.error ?? data.error;
  if (problem) {
    return (
      <Shell>
        <Alert variant="destructive">
          <AlertTitle>Could not load your transactions</AlertTitle>
          <AlertDescription>
            <p>{problem.message}</p>
            <Button variant="outline" size="sm" onClick={() => { void config.refetch(); void data.refetch(); }}>Try again</Button>
          </AlertDescription>
        </Alert>
      </Shell>
    );
  }
  if (!input || !result || !data.data || !config.data) {
    return (
      <Shell>
        <div className="space-y-3" aria-label="Loading">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </Shell>
    );
  }

  const suggestions = suggestGroups(data.data.assets, config.data);
  const newAccounts = data.data.accounts.filter((a) => !config.data.accounts[a.id]).length;
  const checks = result.warnings.filter((w) => w.level !== "info").length;
  const current = tab ?? (config.data.confirmed ? "sales" : "setup");

  return (
    <Shell>
      <div ref={top} />
      {data.data.bankProblem && (
        <Alert className="mb-4">
          <AlertTitle>Exchange rates are not official</AlertTitle>
          <AlertDescription>{data.data.bankProblem} Wealthfolio's own rates were used instead.</AlertDescription>
        </Alert>
      )}
      {config.data.confirmed && (newAccounts > 0 || suggestions.length > 0) && current !== "setup" && (
        <Alert className="mb-4">
          <AlertTitle>Setup needs a look</AlertTitle>
          <AlertDescription>
            {[
              newAccounts > 0 && `${newAccounts} new account${newAccounts > 1 ? "s" : ""}`,
              suggestions.length > 0 && `${suggestions.length} possible duplicate listing${suggestions.length > 1 ? "s" : ""}`,
            ].filter(Boolean).join(" and ")}
            <Button variant="link" size="sm" onClick={() => setTab("setup")}>Open setup</Button>
          </AlertDescription>
        </Alert>
      )}
      <Tabs value={current} onValueChange={setTab}>
        <TabsList className="mb-4" style={{ maxWidth: "100%", overflowX: "auto", justifyContent: "flex-start" }}>
          <TabsTrigger style={KEEP} value="sales">Sales</TabsTrigger>
          <TabsTrigger style={KEEP} value="presale">Before you sell</TabsTrigger>
          <TabsTrigger style={KEEP} value="positions">Cost base</TabsTrigger>
          <TabsTrigger style={KEEP} value="slips">T3 slips</TabsTrigger>
          <TabsTrigger style={KEEP} value="t1135">T1135</TabsTrigger>
          <TabsTrigger style={KEEP} value="checks">Checks{checks > 0 ? ` (${checks})` : ""}</TabsTrigger>
          <TabsTrigger style={KEEP} value="setup">Setup</TabsTrigger>
        </TabsList>
        <TabsContent value="sales"><SalesTab ctx={ctx} result={result} today={data.data.today} onChecks={() => setTab("checks")} /></TabsContent>
        <TabsContent value="presale"><PresaleTab ctx={ctx} data={data.data} input={input} result={result} /></TabsContent>
        <TabsContent value="positions"><PositionsTab positions={result.positions} /></TabsContent>
        <TabsContent value="slips"><SlipsTab data={data.data} input={input} result={result} config={config.data} onSave={save} /></TabsContent>
        <TabsContent value="t1135"><T1135Tab data={data.data} input={input} result={result} config={config.data} onSave={save} onChecks={() => setTab("checks")} /></TabsContent>
        <TabsContent value="checks"><ChecksTab warnings={result.warnings} /></TabsContent>
        <TabsContent value="setup">
          <SetupTab
            key={JSON.stringify(config.data)}
            accounts={data.data.accounts}
            assets={data.data.assets}
            config={config.data}
            onSave={async (next) => { await save(next); setTab("sales"); }}
          />
        </TabsContent>
      </Tabs>
      <p className="text-muted-foreground mt-6 text-xs">
        Not tax advice. Check these figures against your slips and statements before you file.
      </p>
    </Shell>
  );
}

const Shell = ({ children }: { children: React.ReactNode }) => (
  <Page>
    <PageHeader heading="Canadian Tax Toolkit" />
    <PageContent>{children}</PageContent>
  </Page>
);
