/** The first overload has no number in the URL, so every overload has only one URL */
export const toOverloadParam = (index: number) => (index > 0 ? `${index + 1}` : undefined);

export const toOverloadIndex = (param?: string) => (param === undefined ? 0 : Number(param) - 1);
