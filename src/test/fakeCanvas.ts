/** A 2D context that draws nothing. `onCall` sees every method call and property change. */
export function createFakeContext(
  onCall: (name: string, args: unknown[]) => void = () => {}
): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => {} };
  return new Proxy({} as Record<string, unknown>, {
    get(target, name: string) {
      if (name in target) return target[name];
      return (...args: unknown[]) => {
        onCall(name, args);
        if (name === 'measureText') return { width: String(args[0]).length * 8 };
        if (name.startsWith('create')) return gradient;
        return undefined;
      };
    },
    set(target, name: string, value) {
      target[name] = value;
      onCall(name, [value]);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}
