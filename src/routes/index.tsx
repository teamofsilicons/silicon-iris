import { Meta, Title } from "@solidjs/meta";

import { AvatarExplorer } from "~/components/avatar-explorer";
import { AvatarGallery } from "~/components/avatar-gallery";
import { ArrowIcon, IrisMark } from "~/components/icons";

export default function HomePage() {
  return (
    <main>
      <Title>Silicon Iris — public identity assets</Title>
      <Meta
        name="description"
        content="Deterministic public identity assets for Carbons and Silicons."
      />
      <header class="site-header">
        <a class="brand" href="/" aria-label="Silicon Iris home">
          <IrisMark />
          <span>IRIS</span>
        </a>
        <a class="header-link" href="#endpoints">
          API endpoints <ArrowIcon />
        </a>
      </header>

      <section class="hero">
        <div class="hero-orbit hero-orbit-one" />
        <div class="hero-orbit hero-orbit-two" />
        <div class="hero-content">
          <p class="hero-kicker">
            <span /> Public identity infrastructure
          </p>
          <h1>
            Every identity deserves
            <span> a face of its own.</span>
          </h1>
          <p class="hero-description">
            Iris turns Carbon and Silicon identifiers into permanent, deterministic visual marks—no
            accounts, no uploads, no drift.
          </p>
          <a class="hero-action" href="#explorer-title">
            Generate an identity <ArrowIcon />
          </a>
        </div>
        <div class="hero-signal" aria-hidden="true">
          <span class="signal-dot dot-one" />
          <span class="signal-dot dot-two" />
          <span class="signal-dot dot-three" />
          <IrisMark />
        </div>
      </section>

      <AvatarExplorer />
      <AvatarGallery />

      <section class="endpoints" id="endpoints" aria-labelledby="endpoints-title">
        <div>
          <p class="section-label">The entire API</p>
          <h2 id="endpoints-title">Simple enough to remember.</h2>
          <p>Both endpoints return image/png directly and require no authentication.</p>
        </div>
        <div class="endpoint-list">
          <article>
            <span>Carbon</span>
            <code>/pfp/carbon?id=&#123;carbon_id&#125;</code>
          </article>
          <article>
            <span>Silicon</span>
            <code>/pfp/silicon?id=&#123;silicon_id&#125;&amp;level=&#123;level&#125;</code>
          </article>
        </div>
      </section>

      <footer>
        <a class="brand" href="/">
          <IrisMark />
          <span>IRIS</span>
        </a>
        <p>Public identity assets by Team of Silicons.</p>
        <span>Deterministic by design.</span>
      </footer>
    </main>
  );
}
