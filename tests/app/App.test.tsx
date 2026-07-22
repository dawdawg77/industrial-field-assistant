import { create, act } from 'react-test-renderer';

import App from '@app/App';

describe('App shell', () => {
  it('renders without crashing', () => {
    let renderer: ReturnType<typeof create> | undefined;

    act(() => {
      renderer = create(<App />);
    });

    expect(renderer!.toJSON()).toBeTruthy();
  });
});
