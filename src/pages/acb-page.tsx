import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AddonContext } from "@wealthfolio/addon-sdk";
import {
  Alert, AlertDescription, AlertTitle, Button, Page, PageContent, PageHeader, Skeleton,
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@wealthfolio/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Config, suggestGroups } from "../config";
import { analyse, loadConfig, loadData, saveConfig } from "../data";
import { ChecksTab } from "./checks-tab";
import { PositionsTab } from "./positions-tab";
import { SalesTab } from "./sales-tab";
import { SetupTab } from "./setup-tab";

export default function AcbPage({ ctx }: { ctx: AddonContext }) {
  const client = useQueryClient();
  const [tab, setTab] = useState<string | null>(null);
  const config = useQuery({ queryKey: ["canadian-acb", "config"], queryFn: () => loadConfig(ctx.api) });
  const data = useQuery({ queryKey: ["canadian-acb", "data"], queryFn: () => loadData(ctx.api), staleTime: 60_000 });
  const result = useMemo(
    () => (data.data && config.data ? analyse(data.data, config.data) : null),
    [data.data, config.data],
  );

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
  if (!result || !data.data || !config.data) {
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
        <TabsList className="mb-4">
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="positions">Cost base</TabsTrigger>
          <TabsTrigger value="checks">Checks{checks > 0 ? ` (${checks})` : ""}</TabsTrigger>
          <TabsTrigger value="setup">Setup</TabsTrigger>
        </TabsList>
        <TabsContent value="sales"><SalesTab ctx={ctx} result={result} today={data.data.today} onChecks={() => setTab("checks")} /></TabsContent>
        <TabsContent value="positions"><PositionsTab positions={result.positions} /></TabsContent>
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
        Not tax advice. Check these figures against your slips and statements, or with an accountant, before you file.
      </p>
    </Shell>
  );
}

const Shell = ({ children }: { children: React.ReactNode }) => (
  <Page>
    <PageHeader heading="Canadian ACB" />
    <PageContent>{children}</PageContent>
  </Page>
);
