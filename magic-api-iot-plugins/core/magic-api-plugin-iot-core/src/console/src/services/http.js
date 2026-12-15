export async function getJson(url) {
  const response = await fetch(url);
  const result = await response.json();
  if (!response.ok || typeof result?.code === 'number' && result.code !== 200) {
    throw new Error(result?.message || result?.msg || `${response.status} ${response.statusText}`);
  }
  return result;
}
export async function readMutationResponse(response) {
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok || typeof result?.code === 'number' && result.code !== 200) {
    throw new Error(result?.message || result?.msg || `${response.status} ${response.statusText}`);
  }
  return result;
}
