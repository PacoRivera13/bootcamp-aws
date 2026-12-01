# StudyNotes – clase 03: `GET /health`

Un solo stack CDK (`StudyNotesClass3`), fijado a la región **`us-east-2`** en `bin/app.ts` (la SCP de la organización bloquea `us-east-1`), con:

- Lambda `studynotes-class3-health`: Node.js 22, arm64, 128 MB y timeout de 3 s.
- API Gateway HTTP API con una sola ruta, `GET /health`, y throttling de 10 req/s (burst 20).
- Log group `/aws/lambda/studynotes-class3-health` con retención de 1 semana y `RemovalPolicy.DESTROY`.
- Un rol de ejecución que solo puede escribir sus logs.

La respuesta tiene esta forma:

```json
{ "ok": true, "service": "studynotes", "class": "clase-03", "time": "2026-11-30T12:00:00.000Z" }
```

## Comandos

```bash
npm install
npx cdk synth
npx cdk diff StudyNotesClass3
npx cdk deploy StudyNotesClass3     # la primera vez en cada cuenta/región: npx cdk bootstrap
curl "$(aws cloudformation describe-stacks --stack-name StudyNotesClass3 \
  --query "Stacks[0].Outputs[?OutputKey=='HealthUrl'].OutputValue" --output text)"
```

## Borrado

```bash
npx cdk destroy StudyNotesClass3
```

Este comando borra todos los recursos del stack, incluido el log group. El stack `CDKToolkit` (bucket y repositorio ECR del bootstrap) es compartido por todos los proyectos CDK de la cuenta y región, así que no se borra. Si ya no lo necesitas, primero vacía su bucket y después elimínalo desde CloudFormation.

## Lo público y el costo

- La URL `/health` es pública y no pide autenticación. Solo devuelve datos no sensibles.
- Con poco tráfico el costo es de ~$0–0,05 al mes: Lambda entra en el free tier y HTTP API cuesta $1 por millón de solicitudes.
