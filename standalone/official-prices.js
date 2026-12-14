// Bundled offline fallback. Background synchronization supplies validated updates.
// USD per million Standard / short-context text tokens; exact model IDs only.
export const OFFICIAL_PRICE_DATE = '2026-12-14';
export const OFFICIAL_PRICE_SOURCE = 'https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en';
export const GPT63_PRICE_SOURCE = 'https://openai.com/index/introducing-gpt-6-3-astra/';
const rates = (input, cache_read, output) => Object.freeze({ input, cache_read, output });
export const OFFICIAL_PRICES = Object.freeze({
  'gpt-6.3-astra': rates(8, 0.4, 40),
  'gpt-6.2-astra': rates(8, 0.4, 40),
  'gpt-6.2-sol': rates(2, 0.1, 10),
  'gpt-6-astra': rates(10, 1, 50),
  'gpt-6.1-sol': rates(2, 0.1, 10),
  'gpt-5.6-sol': rates(5, 0.5, 30),
  'gpt-5.5': rates(5, 0.5, 30),
});

export function resolveReferencePrice(model, localPrices, synchronizedPrices) {
  if (synchronizedPrices && Object.hasOwn(synchronizedPrices, model)) return {
    ...synchronizedPrices[model], basis: 'official-standard' };
  if (Object.hasOwn(OFFICIAL_PRICES, model)) return { ...OFFICIAL_PRICES[model], basis: 'official-standard',
    verifiedAt: model === 'gpt-6.3-astra' ? OFFICIAL_PRICE_DATE : '2026-12-08',
    sourceUrl: model === 'gpt-6.3-astra' ? GPT63_PRICE_SOURCE : model === 'gpt-5.6-sol' || model === 'gpt-5.5'
      ? 'https://developers.openai.com/api/docs/models/' + model : OFFICIAL_PRICE_SOURCE };
  const price = localPrices?.version === 1 && localPrices.models && Object.hasOwn(localPrices.models, model)
    ? localPrices.models[model] : null;
  return price && [price.input, price.cache_read, price.output].every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0)
    ? { input: price.input, cache_read: price.cache_read, output: price.output, basis: 'local-reference' } : null;
}
