import React, { Fragment, ReactNode } from 'react';
import Head from 'next/head';

import { useAddressBarSize } from '../../../hooks';
import { Footer } from '../Footer';
import { Header } from '../Header';

type Props = {
  children?: ReactNode;
  title?: string;
  description?: string;
};

export const Layout = ({ children, title, description }: Props) => {
  const abSize = useAddressBarSize();

  return (
    <Fragment>
      <Head>
        <title>{`BCG | ${title}`}</title>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="initial-scale=1.0, width=device-width, viewport-fit=cover"
        />
        <meta
          name="description"
          property="og:description"
          content={description}
        />
      </Head>

      <Header />
      <main
        className="site__main"
        style={{
          height: `calc((100vh - 84px) - ${abSize}px)`,
          maxHeight: `calc((100vh - 84px) - ${abSize}px)`,
          minHeight: `calc((100vh - 84px) - ${abSize}px)`,
        }}
      >
        <>
          {children}
          <Footer />
        </>
      </main>
    </Fragment>
  );
};
