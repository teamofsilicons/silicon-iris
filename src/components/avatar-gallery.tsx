import { For } from "solid-js";

import { type AvatarKind } from "~/domain/avatar/types";
import { createAvatarUrl } from "~/lib/avatar-url";

interface GalleryIdentity {
  id: string;
  kind: AvatarKind;
  label: string;
  level?: number;
  role: string;
}

const IDENTITIES: readonly GalleryIdentity[] = [
  { id: "saket", kind: "carbon", label: "Saket", role: "Carbon" },
  { id: "head_of_tech:tos", kind: "silicon", label: "Head of Tech", level: 1, role: "H1" },
  { id: "research:tos", kind: "silicon", label: "Research", level: 2, role: "H2" },
  { id: "shubham", kind: "carbon", label: "Shubham", role: "Carbon" },
  { id: "growth:tos", kind: "silicon", label: "Growth", level: 3, role: "H3" },
];

export function AvatarGallery() {
  return (
    <section class="gallery" aria-labelledby="gallery-title">
      <div class="gallery-heading">
        <div>
          <p class="section-label">Built to be recognized</p>
          <h2 id="gallery-title">A visual fingerprint for every identity.</h2>
        </div>
        <p>
          Carbons glow. Silicons take form. The system stays coherent while every participant
          remains unmistakably their own.
        </p>
      </div>

      <div class="identity-row">
        <For each={IDENTITIES}>
          {(identity) => (
            <article class="identity-card">
              <img
                alt=""
                height="512"
                loading="lazy"
                src={createAvatarUrl(identity.kind, identity.id, identity.level)}
                width="512"
              />
              <div>
                <h3>{identity.label}</h3>
                <p>{identity.role}</p>
              </div>
            </article>
          )}
        </For>
      </div>
    </section>
  );
}
