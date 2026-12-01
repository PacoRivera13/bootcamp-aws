import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';

export class StudyNotesClass3Stack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Log group explícito: retención 1 semana y se borra con `cdk destroy`.
    const logGroup = new logs.LogGroup(this, 'HealthLogs', {
      logGroupName: '/aws/lambda/studynotes-class3-health',
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Rol de ejecución: CDK lo crea con solo AWSLambdaBasicExecutionRole.
    const healthFn = new lambda.Function(this, 'HealthFunction', {
      functionName: 'studynotes-class3-health',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 128,
      timeout: cdk.Duration.seconds(3),
      handler: 'health.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '..', 'lambda')),
      logGroup,
      environment: {
        SERVICE_NAME: 'studynotes',
        CLASS_NAME: 'clase-03',
      },
    });

    // HTTP API pública con una sola ruta: GET /health.
    const httpApi = new apigwv2.HttpApi(this, 'StudyNotesApi', {
      apiName: 'studynotes-class3-api',
      description: 'StudyNotes clase 03',
      createDefaultStage: false,
    });

    new apigwv2.HttpStage(this, 'DefaultStage', {
      httpApi,
      stageName: '$default',
      autoDeploy: true,
      throttle: { rateLimit: 10, burstLimit: 20 },
    });

    // Agrega el permiso lambda:InvokeFunction limitado a esta API.
    httpApi.addRoutes({
      path: '/health',
      methods: [apigwv2.HttpMethod.GET],
      integration: new HttpLambdaIntegration('HealthIntegration', healthFn),
    });

    new cdk.CfnOutput(this, 'HealthUrl', {
      value: `${httpApi.apiEndpoint}/health`,
      description: 'URL pública del health check',
    });
  }
}
