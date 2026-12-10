/**
 * Creates a bounded-concurrency async task limiter preserving FIFO queue order.
 *
 * @param concurrency - Maximum number of tasks allowed to execute simultaneously (minimum 1).
 */
export const createConcurrencyLimiter = (concurrency: number) => {
  const limit = Math.max(1, Math.floor(concurrency));
  let active = 0;
  const queue: Array<() => void> = [];

  const next = () => {
    active--;
    const run = queue.shift();
    if (run) run();
  };

  return <T>(fn: () => Promise<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const execute = () => {
        active++;
        Promise.resolve().then(fn).then(resolve, reject).finally(next);
      };
      if (active < limit) {
        execute();
      } else {
        queue.push(execute);
      }
    });
};
