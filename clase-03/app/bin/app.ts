#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { StudyNotesClass3Stack } from '../lib/studynotes-class3-stack';

const app = new cdk.App();

new StudyNotesClass3Stack(app, 'StudyNotesClass3', {
  // Usa la cuenta/región del perfil activo del AWS CLI.
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
  description: 'StudyNotes - clase 03: endpoint GET /health (Lambda + HTTP API)',
});

cdk.Tags.of(app).add('Project', 'StudyNotes');
cdk.Tags.of(app).add('Class', 'clase-03');
