import { getStorageInfo, jsonResponse, optionsResponse } from './_lib/central.js';

export function OPTIONS(): Response {
  return optionsResponse();
}

export function GET(): Response {
  return jsonResponse({
    ok: true,
    service: 'jaisai-central-api',
    ...getStorageInfo(),
  });
}
