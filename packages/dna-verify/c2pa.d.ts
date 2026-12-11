export type C2paAssertion = { label: string; data: Record<string, unknown> };
export declare const c2paAssertionsOf: (
  document: Record<string, unknown>,
  where: { record: string; status: string; keys: string },
) => C2paAssertion[];
