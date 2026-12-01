#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { StudyNotesClass3Stack } from '../lib/studynotes-class3-stack';

const app = new cdk.App();

new StudyNotesClass3Stack(app, 'StudyNotesClass3', {
  // Cuenta del perfil activo; región fija en us-east-2.
  // La SCP de la organización bloquea otras regiones (p. ej. us-east-1).
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: 'us-east-2',
  },
  description: 'StudyNotes - clase 03: endpoint GET /health (Lambda + HTTP API)',
});

cdk.Tags.of(app).add('Project', 'StudyNotes');
cdk.Tags.of(app).add('Class', 'clase-03');
