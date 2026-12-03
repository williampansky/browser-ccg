import '../node_modules/magic.css/dist/magic.min.css';
import { Fragment, useEffect } from 'react';
import { Provider } from 'react-redux';
import Head from 'next/head';

import type { AppProps } from 'next/app';

import '../styles/site.scss';
import { store } from '../store';
import { siteConfig } from '../app.config';
import { Dispatcher } from '../components';
import { installUiSfx } from '../components/ui-theme/ui-sfx';
import useAppHeight from '../hooks/useAppHeight';
import useConfigCssVariables from '../hooks/useConfigCssVariables';

/**
 * Stops NextJS from breaking the dev page due to the
 * bgio/socketio.js bot actions null error.
 * @see
 *   https://github.com/vercel/next.js/discussions/13387#discussioncomment-101564
 */
export const noOverlayWorkaroundScript = `
  window.addEventListener('error', function(event) {
    event.stopImmediatePropagation();
  });
`;

export default function App({ Component, pageProps }: AppProps) {
  useAppHeight();
  useConfigCssVariables();

  useEffect(() => installUiSfx(), []);

  useEffect(() => {
    if (siteConfig.disableRightClick) {
      document.addEventListener('contextmenu', (event) =>
        event.preventDefault(),
      );
    }
  }, []);

  return (
    <Fragment>
      <Provider store={store}>
        <Head>
          {process.env.NODE_ENV !== 'production' && (
            <script
              dangerouslySetInnerHTML={{ __html: noOverlayWorkaroundScript }}
            />
          )}
        </Head>
        <Component {...pageProps} />
        <Dispatcher />
      </Provider>
    </Fragment>
  );
}
