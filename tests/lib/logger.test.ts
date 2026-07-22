import { createLogger } from '@lib/logger';

describe('createLogger', () => {
  it('prefixes messages with the given scope', () => {
    const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});

    const logger = createLogger('TestScope');
    logger.info('hello');

    expect(infoSpy).toHaveBeenCalledTimes(1);
    expect(infoSpy.mock.calls[0][0]).toContain('[TestScope]');
    expect(infoSpy.mock.calls[0][0]).toContain('hello');

    infoSpy.mockRestore();
  });
});
