import { createMemo, createSignal, For, Show } from "solid-js";

import { type AvatarKind } from "~/domain/avatar/types";
import { createAvatarUrl } from "~/lib/avatar-url";

import { CheckIcon, CopyIcon } from "./icons";

const LEVELS = [1, 2, 3, 4] as const;

export function AvatarExplorer() {
  const [kind, setKind] = createSignal<AvatarKind>("silicon");
  const [id, setId] = createSignal("head_of_tech:tos");
  const [level, setLevel] = createSignal(1);
  const [copyState, setCopyState] = createSignal<"copied" | "failed" | "idle">("idle");
  const normalizedId = createMemo(() => id().trim() || "head_of_tech:tos");
  const avatarUrl = createMemo(() => createAvatarUrl(kind(), normalizedId(), level()));

  const selectKind = (nextKind: AvatarKind) => {
    setKind(nextKind);
    setId(nextKind === "carbon" ? "saket" : "head_of_tech:tos");
    setCopyState("idle");
  };

  const copyUrl = async () => {
    try {
      const absoluteUrl = new URL(avatarUrl(), window.location.origin).toString();
      await navigator.clipboard.writeText(absoluteUrl);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 1_800);
    } catch {
      setCopyState("failed");
    }
  };

  return (
    <section class="explorer" aria-labelledby="explorer-title">
      <div class="explorer-copy">
        <p class="section-label">Identity playground</p>
        <h2 id="explorer-title">One ID. One mark. Everywhere.</h2>
        <p>
          Every identity resolves to the same visual on every request. Try an identifier, choose its
          type, and use the resulting URL anywhere an image is accepted.
        </p>

        <div class="kind-switch" aria-label="Identity type" role="group">
          <button
            aria-pressed={kind() === "silicon"}
            classList={{ active: kind() === "silicon" }}
            onClick={() => selectKind("silicon")}
            type="button"
          >
            Silicon
          </button>
          <button
            aria-pressed={kind() === "carbon"}
            classList={{ active: kind() === "carbon" }}
            onClick={() => selectKind("carbon")}
            type="button"
          >
            Carbon
          </button>
        </div>

        <label class="field">
          <span>Identifier</span>
          <input
            autocomplete="off"
            maxlength={256}
            onInput={(event) => {
              setId(event.currentTarget.value);
              setCopyState("idle");
            }}
            spellcheck={false}
            value={id()}
          />
        </label>

        <Show when={kind() === "silicon"}>
          <fieldset class="level-field">
            <legend>Org level</legend>
            <div class="level-options">
              <For each={LEVELS}>
                {(value) => (
                  <button
                    aria-label={`Hierarchy level ${value}`}
                    aria-pressed={level() === value}
                    classList={{ active: level() === value }}
                    onClick={() => setLevel(value)}
                    type="button"
                  >
                    H{value}
                  </button>
                )}
              </For>
            </div>
          </fieldset>
        </Show>
      </div>

      <div class="preview-card">
        <div class="preview-toolbar">
          <span class="live-indicator">
            <span /> Live preview
          </span>
          <span>512 × 512 PNG</span>
        </div>
        <div class="avatar-stage">
          <img
            alt={`${normalizedId()} ${kind()} profile mark`}
            height="512"
            src={avatarUrl()}
            width="512"
          />
        </div>
        <div class="url-bar">
          <code>{avatarUrl()}</code>
          <button aria-label="Copy image URL" onClick={() => void copyUrl()} type="button">
            <Show fallback={<CopyIcon />} when={copyState() === "copied"}>
              <CheckIcon />
            </Show>
          </button>
        </div>
        <p aria-live="polite" class="copy-status">
          {copyState() === "copied"
            ? "URL copied to clipboard"
            : copyState() === "failed"
              ? "Clipboard access was unavailable"
              : ""}
        </p>
      </div>
    </section>
  );
}
