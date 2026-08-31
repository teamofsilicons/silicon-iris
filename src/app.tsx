import { MetaProvider, Title } from "@solidjs/meta";
import { Router } from "@solidjs/router";
import { FileRoutes } from "@solidjs/start/router";
import { Suspense, type ParentProps } from "solid-js";

import "~/styles/global.css";

function ApplicationShell(props: ParentProps) {
  return (
    <MetaProvider>
      <Title>Silicon Iris</Title>
      <Suspense>{props.children}</Suspense>
    </MetaProvider>
  );
}

export default function App() {
  return (
    <Router root={ApplicationShell}>
      <FileRoutes />
    </Router>
  );
}
