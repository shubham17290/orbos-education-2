import { Container } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { domains } from "@/config/modules";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Phase 00 foundation page.
 *
 * Intentionally NOT a dashboard: it only confirms the foundation renders and
 * lists the planned domains from the registry. Replaced in a later phase.
 */
export default function HomePage() {
  return (
    <main className="flex flex-1 items-center py-16 sm:py-24">
      <Container size="default" className="flex flex-col gap-10">
        <header className="flex max-w-2xl flex-col gap-4">
          <Badge variant="secondary">{siteConfig.orb.module}</Badge>
          <h1 className="text-3xl font-semibold sm:text-4xl">
            {siteConfig.name}
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            {siteConfig.description}
          </p>
        </header>

        <section aria-labelledby="domains-heading" className="flex flex-col gap-4">
          <h2
            id="domains-heading"
            className="text-sm font-medium tracking-wide text-muted-foreground uppercase"
          >
            Functional domains
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {domains.map((domain) => {
              const Icon = domain.icon;
              return (
                <li key={domain.id}>
                  <Card className="h-full">
                    <CardHeader>
                      <div className="flex items-center justify-between gap-3">
                        <Icon
                          aria-hidden="true"
                          className={cn("size-5", domain.accentClassName)}
                        />
                        <Badge variant="outline" className="capitalize">
                          {domain.status}
                        </Badge>
                      </div>
                      <CardTitle className="pt-2">{domain.name}</CardTitle>
                      <CardDescription>{domain.summary}</CardDescription>
                    </CardHeader>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      </Container>
    </main>
  );
}
