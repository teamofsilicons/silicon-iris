import { Title } from "@solidjs/meta";
import { HttpStatusCode } from "@solidjs/start";

export default function NotFoundPage() {
  return (
    <main class="temporary-shell">
      <Title>Not found — Silicon Iris</Title>
      <HttpStatusCode code={404} />
      <p class="eyebrow">404</p>
      <h1>Asset not found</h1>
      <a href="/">Return to Silicon Iris</a>
    </main>
  );
}
