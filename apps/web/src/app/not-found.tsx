import { Button } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { ErrorState } from "@/components/feedback"
import { StatusPage } from "@/components/feedback/status-page"
import { NavigationSearch } from "@/components/navigation-search"
import { docsSearchPages } from "@/lib/docs/source"

export default function NotFound() {
  return (
    <StatusPage>
      <ErrorState
        error="404"
        layout="full-page"
        action={{ href: "/", label: "Return to Rabit" }}
        secondaryControl={
          <NavigationSearch
            documentation
            groups={[{ label: "Documentation", pages: docsSearchPages }]}
            trigger={
              <Button
                variant="secondary"
                size="lg"
                leading={<Icon name="search" size={16} />}
              >
                Search docs
              </Button>
            }
          />
        }
      />
    </StatusPage>
  )
}
