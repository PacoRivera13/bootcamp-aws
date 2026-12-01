# bootcamp-aws · StudyNotes

My AWS bootcamp work. Each class lives in its own folder and adds one piece to **StudyNotes**, a small serverless API built step by step with **AWS CDK (TypeScript)**.

| Class | Folder | What it adds |
|---|---|---|
| 03 | [`clase-03/app`](clase-03/app) | First resource: a public `GET /health` endpoint (Lambda + API Gateway) |

---

## Class 03 – `GET /health`

### What it does

```http
GET /health
```

```json
{ "ok": true, "service": "studynotes", "class": "clase-03", "time": "2026-11-30T23:57:15.286Z" }
```

### Architecture

```mermaid
flowchart LR
    U([Client / curl]) -->|HTTPS GET /health| A[API Gateway<br/>HTTP API<br/>stage $default<br/>throttle 10 rps / burst 20]
    A -->|AWS_PROXY, payload 2.0| L[Lambda<br/>studynotes-class3-health<br/>Node.js 22 · arm64 · 128 MB]
    L -->|logs| C[(CloudWatch Logs<br/>retention 1 week)]
    R[IAM role<br/>AWSLambdaBasicExecutionRole] -.assumed by.-> L
```

Everything is in **one CloudFormation stack: `StudyNotesClass3`**. It deploys, updates and gets deleted as a single unit.

| Resource | Why it exists |
|---|---|
| `AWS::Lambda::Function` | Builds the JSON response |
| `AWS::IAM::Role` | Execution role: the function can only write its own logs |
| `AWS::Logs::LogGroup` | Explicit log group: 7-day retention, deleted with the stack |
| `AWS::ApiGatewayV2::Api` / `Route` / `Integration` / `Stage` | The public HTTP endpoint |
| `AWS::Lambda::Permission` | Lets *only this API* (route `/health`) invoke the function |

### Project layout

```
clase-03/app/
├── bin/app.ts                      # CDK entry point: creates the StudyNotesClass3 stack
├── lib/studynotes-class3-stack.ts  # The stack: Lambda, log group, HTTP API, output
├── lambda/health.mjs               # Lambda handler (no dependencies)
├── cdk.json                        # How CDK runs the app (ts-node)
├── package.json / tsconfig.json
└── README.md                       # Short per-class notes
```

### Prerequisites

- Node.js 22+ and npm
- AWS CLI v2 with a configured profile set to **`us-east-2` (US East – Ohio)**. The stack uses the profile's account, but its region is **pinned to `us-east-2`** in `bin/app.ts`.
  > The bootcamp organization's Service Control Policy denies CloudFormation, Lambda and API Gateway in other regions, including `us-east-1`. Keep everything in `us-east-2`.
- The CDK CLI does not need to be installed globally: it's a dev dependency, so use `npx cdk`.

### Deploy, test, destroy

```powershell
cd clase-03/app
npm install

npx cdk synth                     # generate the CloudFormation template
npx cdk diff StudyNotesClass3     # preview the changes (like `az deployment group what-if`)
npx cdk bootstrap                 # only once per account + region
npx cdk deploy StudyNotesClass3   # prints the HealthUrl output
```

```powershell
$url = aws cloudformation describe-stacks --stack-name StudyNotesClass3 `
  --query "Stacks[0].Outputs[?OutputKey=='HealthUrl'].OutputValue" --output text
curl.exe -i $url
```

To remove everything:

```powershell
npx cdk destroy StudyNotesClass3
```

> `cdk destroy` doesn't remove the shared **`CDKToolkit`** bootstrap stack (S3 assets bucket, ECR repo, deploy roles). Delete it from CloudFormation, after emptying its bucket, only if no other CDK app in that account and region uses it.

### Security notes

- **Public:** only `GET /health`. It has no auth (`AuthorizationType: NONE`) and returns no sensitive data. Any other path or method returns `404` from API Gateway and never reaches Lambda.
- **Not public:** the Lambda (its resource policy only allows this API), the logs and the bootstrap bucket.
- **Throttling** on the stage (10 req/s, burst 20) caps abuse and cost.
- **Known follow-ups, not done yet:**
  - `AWSLambdaBasicExecutionRole` grants `logs:*` actions on `Resource: "*"`. It could be scoped to this function's log group only.
  - The invoke permission's `SourceArn` is `…/*/*/health` and could be narrowed to `…/$default/GET/health`.
  - The API stage has **no access logs**, so there's no record of caller IP, status or latency.
  - The default bootstrap gives the CloudFormation execution role `AdministratorAccess`. It could be bootstrapped with `--cloudformation-execution-policies`.

### Cost (low traffic)

| Service | Estimate |
|---|---|
| Lambda | $0: within the always-free tier of 1M requests/month |
| API Gateway HTTP API | $1.00 per million requests, so about $0.01 for ~10k requests |
| CloudWatch Logs | $0: far below the 5 GB free ingest |
| **Total** | **≈ $0 – $0.05 / month** |

### Lessons learned: debugging a broken Lambda

To practice debugging, the handler was broken on purpose:

```js
const config = JSON.parse(process.env.HEALTH_CONFIG); // variable doesn't exist
```

- **Symptom:** every call returned `HTTP 500 {"message":"Internal Server Error"}`, and API Gateway gave no further detail.
- **CloudWatch logs** (`/aws/lambda/studynotes-class3-health`) showed:
  ```
  ERROR Uncaught Exception {"errorType":"Runtime.UserCodeSyntaxError",
        "errorMessage":"SyntaxError: \"undefined\" is not valid JSON", ... at _loadUserApp ...}
  INIT_REPORT Init Duration: 90.00 ms  Phase: init  Status: error
  ```
- **How to read them:**
  - `Phase: init` and `_loadUserApp` mean the crash happened while *loading the module*, not inside the handler, so **100%** of requests failed.
  - `Runtime.UserCodeSyntaxError` is misleading: it wasn't a syntax error in the code. Node labels the `SyntaxError` thrown by `JSON.parse(undefined)` that way.
- **Fix:** read plain environment variables with defaults and don't parse anything at module load.

### Where to look in the AWS console

- **Set the region first.** The region selector in the top-right corner filters almost everything. Choose **US East (Ohio) – `us-east-2`**.
- **CloudFormation → Stacks → `StudyNotesClass3` → Resources** lists every resource, with links.
- **Resource Groups & Tag Editor** can find them by tag: `Project=StudyNotes` or `Class=clase-03`.
- **CloudTrail → Event history** shows who created or changed what. Resources are created by `cdk-…-cfn-exec-role`, on behalf of CloudFormation.
- **CloudWatch → Log groups → `/aws/lambda/studynotes-class3-health`** has the function's logs.

---

## Coming from Azure? Quick map

| Azure | AWS (this repo) |
|---|---|
| Resource group / deployment | CloudFormation **stack** |
| Bicep / ARM template | **CDK** (TypeScript) → CloudFormation template |
| `az deployment group what-if` | `cdk diff` |
| `az deployment group create` | `cdk deploy` |
| Delete resource group | `cdk destroy` |
| Azure Functions | AWS **Lambda** |
| HTTP trigger / API Management | **API Gateway** HTTP API |
| Managed Identity + role assignment | **IAM role** + policies |
| Log Analytics / App Insights | **CloudWatch** Logs |
| Activity Log | **CloudTrail** |
| Portal shows all regions in an RG | Console is **per region**: check the selector |
| Tags + resource group view | Tags + **Resource Groups & Tag Editor** |
