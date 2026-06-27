import { type DemoApp } from "./apps"

export type DeploymentStatus = "succeeded" | "failed" | "in_progress" | "rolled_back"

export type Deployment = {
  id: string
  version: string
  status: DeploymentStatus
  trigger: "manual" | "git_push" | "api"
  triggeredBy: string
  branch: string
  commitHash: string
  commitMessage: string
  startedAt: string
  duration: string
  resourcesAffected: number
  changelog: string[]
}

export function getDeployments(app: DemoApp): Deployment[] {
  return [
    {
      id: "dep-001",
      version: "v1.0.0",
      status: "succeeded",
      trigger: "manual",
      triggeredBy: app.source === "davi" ? "davi" : "mason-demo",
      branch: "main",
      commitHash: "ac2f1db9",
      commitMessage:
        app.source === "davi"
          ? `Imported ${app.name} from connected AWS account`
          : `Initial deployment of ${app.name} via Mason sandbox`,
      startedAt: "Just now",
      duration: "48s",
      resourcesAffected: app.resources.length,
      changelog: app.resources.map((r) => `Provisioned ${r.name} (${r.type})`),
    },
    {
      id: "dep-000",
      version: "v0.0.0",
      status: "succeeded",
      trigger: "api",
      triggeredBy: "mason-system",
      branch: "main",
      commitHash: "00000000",
      commitMessage: "Infrastructure plan generated",
      startedAt: "5 min ago",
      duration: "2s",
      resourcesAffected: 0,
      changelog: [
        `Generated infrastructure plan for ${app.name}`,
        `Selected ${app.resources.length} resources based on app requirements`,
        `Estimated monthly cost: $${app.monthlyCost}/mo`,
      ],
    },
  ]
}
