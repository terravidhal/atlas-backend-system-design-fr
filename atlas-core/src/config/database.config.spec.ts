import { buildDataSourceOptions } from './database.config.js';

describe('buildDataSourceOptions', () => {
  const base = {
    url: 'postgres://atlas:dev_only@localhost:55432/atlas',
    logging: false,
  };

  it('sets the pg pool size from the configuration', () => {
    const options = buildDataSourceOptions({ ...base, poolMax: 20 }, []);

    expect(options.extra).toEqual({ max: 20 });
  });

  it('keeps the same pool size when it is the default', () => {
    const options = buildDataSourceOptions({ ...base, poolMax: 10 }, []);

    expect(options.extra).toEqual({ max: 10 });
  });
});
