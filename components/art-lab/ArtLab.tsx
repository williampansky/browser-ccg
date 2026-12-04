import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Checkbox, Group, Select, TextInput } from '../ui';
import { CardLookup } from './CardLookup';
import { loadHsCards } from '../../engine';
import { createMinion } from '../../engine/rules/minion';
import { CardFace } from '../play-board/CardFace';
import { MinionFace } from '../play-board/MinionFace';
import minionStyles from '../minion/minion.module.scss';
import {
  ArtKind,
  DEFAULT_FOCUS,
  Focus,
  OUTPUTS,
  cropBox,
} from '../../scripts/art/crop';
import type { FieldInfo, FieldValue } from '../../scripts/art/airtable-card';
import type { ArtistSuggestions } from '../../scripts/art/artists';

/**
 * Same list as LOCKED_FIELDS in scripts/art/airtable-card.ts
 * (that module uses fs, so it can't be imported here)
 */
const LOCKED = ['id', 'set', 'isEntourage'];

/**
 * Fields of a card, as returned by the Airtable API. The `fields` object is the
 * actual card data; `schema` describes the fields and their types; `hasMaster`
 * is true if a master picture exists in art-inbox/; `artists` lists the
 * known artist names and URLs.
 */
type Fields = Record<string, FieldValue>;

/**
 * The response from the server when looking up a card by id or name. It
 * includes the card's fields, the schema of those fields, whether a master
 * picture exists, and suggestions for artist names and URLs.
 */
interface CardResponse {
  id: string;
  recordId: string;
  fields: Fields;
  schema: FieldInfo[];
  hasMaster: boolean;
  artists: ArtistSuggestions;
}

/**
 * Load the cards from the local data/ directory. This is used to render the
 * final card as the game would draw it, so the user can compare it to the
 * current art on disk and the master picture.
 */
const hsCards = loadHsCards().cards;

/**
 * String constants for the kinds of art that can be edited in the art lab.
 * These are used to determine which files to read and write, and how to frame
 * the master picture for each kind.
 */
const KINDS: ArtKind[] = ['card', 'minion', 'deck'];

/**
 * The width of the preview images for each kind of art. The height is
 * calculated based on the aspect ratio of the output size for that kind.
 */
const PREVIEW_W: Record<ArtKind, number> = {
  card: 260,
  deck: 480,
  minion: 208,
};

/**
 * Clamp a number to the range [0, 1]. This is used to ensure that the focus
 * coordinates for the master picture stay within the bounds of the image.
 */
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * A simple wrapper around fetch that throws an error if the response is not ok,
 * and returns the parsed JSON otherwise. This is used to communicate with the
 * server-side API routes for looking up cards, uploading master pictures, and
 * rendering images.
 */
const api = async (url: string, init?: RequestInit) => {
  const res = await fetch(url, init);
  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const fallback = `HTTP ${res.status} (the server crashed; see the terminal)`;
    throw new Error(json.error || fallback);
  }

  return json;
};

/**
 * Send a POST request with a JSON body to the given URL, and return the parsed
 * JSON response. This is used to send edits to the server for saving to
 * Airtable
 * or rendering images.
 */
const post = (url: string, body: unknown) => {
  return api(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
};

/**
 * One crop: the master shown through the output's frame (drag to move it,
 * sliders to zoom); the file on disk now sits beside it.
 */
const CropPanel = ({
  kind,
  src,
  size,
  focus,
  onFocus,
  current,
  on,
  onOn,
}: {
  kind: ArtKind;
  src: string;
  size: { w: number; h: number };
  focus: Focus;
  onFocus: (f: Focus) => void;
  current: string;
  on: boolean;
  onOn: (on: boolean) => void;
}) => {
  const out = OUTPUTS[kind];
  const W = PREVIEW_W[kind];
  const H = Math.round((W * out.height) / out.width);
  const box = cropBox(size.w, size.h, out.width / out.height, focus);
  const scale = W / box.width;
  const drag = useRef<{ x: number; y: number; f: Focus } | null>(null);
  return (
    <Group style={{ padding: 12, marginBottom: 12 }}>
      <Checkbox checked={on} onChange={onOn}>
        {kind.toUpperCase()} ({out.width} x {out.height})
      </Checkbox>
      <div
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          marginTop: 8,
        }}
      >
        <div>
          <div
            title="Drag to move the crop"
            style={{
              width: W,
              height: H,
              cursor: 'grab',
              touchAction: 'none',
              backgroundImage: `url(${src})`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: `${size.w * scale}px ${size.h * scale}px`,
              backgroundPosition: `${-box.left * scale}px ${-box.top * scale}px`,
              outline: '1px solid #888',
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, f: focus };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              // Dragging the picture right moves the crop window left over it,
              // so focus goes the other way.
              onFocus({
                ...d.f,
                x: clamp01(d.f.x - (e.clientX - d.x) / scale / size.w),
                y: clamp01(d.f.y - (e.clientY - d.y) / scale / size.h),
              });
            }}
            onPointerUp={() => (drag.current = null)}
          />
          <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>new</div>
        </div>
        <div>
          <img
            src={current}
            alt={`current ${kind}`}
            style={{
              width: W,
              height: H,
              objectFit: 'cover',
              outline: '1px solid #888',
              display: 'block',
            }}
          />
          <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
            on disk now
          </div>
        </div>
      </div>
      {(['x', 'y', 'zoom'] as const).map((k) => (
        <label
          key={k}
          style={{
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            marginTop: 6,
            fontSize: 12,
          }}
        >
          <span style={{ width: 36 }}>{k}</span>
          <input
            type="range"
            aria-label={`${kind} ${k}`}
            min={k === 'zoom' ? 1 : 0}
            max={k === 'zoom' ? 4 : 1}
            step={0.005}
            value={focus[k]}
            onChange={(e) => onFocus({ ...focus, [k]: Number(e.target.value) })}
            style={{ flex: 1 }}
          />
          <span style={{ width: 40, textAlign: 'right' }}>
            {focus[k].toFixed(2)}
          </span>
        </label>
      ))}
    </Group>
  );
};

/**
 * The card as the game draws it (frame, text, art), from the committed data/:
 * an Airtable save with "pull" refreshes it.
 */
const FinalCard = ({ id }: { id: string }) => {
  const card = hsCards.find((c) => c.id === id);
  return (
    <Group style={{ padding: 12, marginBottom: 12 }}>
      <strong>Final card</strong>
      <div
        style={{
          display: 'flex',
          gap: 48,
          flexWrap: 'wrap',
          alignItems: 'center',
          marginTop: 8,
        }}
      >
        {card ? (
          <CardFace card={card} width={260} />
        ) : (
          <span style={{ fontSize: 12, opacity: 0.7 }}>
            {id} is not in the game data (data/), so there is no card to draw.
          </span>
        )}
        {card && card.type === 'minion' && (
          <div
            className={minionStyles.slot}
            style={{ ['--m-h' as string]: '150px' }}
          >
            <MinionFace
              card={card}
              m={createMinion(card, 1, 0, 1)}
              turn={1}
              sick={false}
            />
          </div>
        )}
      </div>
    </Group>
  );
};

/**
 * The three files the game reads for this card, straight from
 * public/images/sets
 * (a missing file says so instead of showing a broken image).
 */
const CurrentArt = ({ urls }: { urls: Record<ArtKind, string> }) => {
  const [missing, setMissing] = useState<Record<string, boolean>>({});
  return (
    <Group style={{ padding: 12, marginBottom: 12 }}>
      <strong>Current art on disk</strong>
      <div
        style={{
          display: 'flex',
          gap: 16,
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          marginTop: 8,
        }}
      >
        {KINDS.map((k) => (
          <figure key={k} style={{ margin: 0 }}>
            {missing[urls[k]] ? (
              <div
                style={{
                  width: PREVIEW_W[k] / 2,
                  padding: 8,
                  outline: '1px dashed #888',
                  fontSize: 12,
                }}
              >
                no {k.toUpperCase()} file
              </div>
            ) : (
              <img
                src={urls[k]}
                alt={`current ${k}`}
                onError={() => setMissing((m) => ({ ...m, [urls[k]]: true }))}
                style={{
                  width: PREVIEW_W[k],
                  maxWidth: '100%',
                  display: 'block',
                  outline: '1px solid #888',
                }}
              />
            )}
            <figcaption style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
              {k.toUpperCase()} ({OUTPUTS[k].width} x {OUTPUTS[k].height})
            </figcaption>
          </figure>
        ))}
      </div>
    </Group>
  );
};

/**
 * Field editor: checkbox, select, multi-select, long text, number, or string
 * with optional suggestions. The edited value is sent to the parent via
 * onChange.
 */
const FieldEditor = ({
  info,
  value,
  onChange,
  suggestions,
}: {
  info: FieldInfo;
  value: FieldValue | undefined;
  onChange: (v: FieldValue) => void;
  suggestions?: string[];
}) => {
  switch (info.kind) {
    case 'checkbox':
      return (
        <Checkbox checked={!!value} onChange={onChange}>
          {info.name}
        </Checkbox>
      );
    case 'select':
      return (
        <label>
          {info.name}
          <Select
            aria-label={info.name}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value || null)}
            style={{ width: '100%' }}
          >
            <option value="" />
            {info.choices?.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </label>
      );
    case 'multi': {
      const sel = (value as string[]) ?? [];
      return (
        <details>
          <summary>
            {info.name} ({sel.length})
          </summary>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '2px 14px',
              marginTop: 4,
            }}
          >
            {info.choices?.map((c) => (
              <Checkbox
                key={c}
                checked={sel.includes(c)}
                onChange={(on) =>
                  onChange(on ? [...sel, c] : sel.filter((s) => s !== c))
                }
              >
                {c}
              </Checkbox>
            ))}
          </div>
        </details>
      );
    }
    case 'longText':
      return (
        <label>
          {info.name}
          <textarea
            className="ui-field"
            aria-label={info.name}
            rows={3}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            style={{ width: '100%', resize: 'vertical' }}
          />
        </label>
      );
    case 'number':
      return (
        <label>
          {info.name}
          <TextInput
            aria-label={info.name}
            type="number"
            value={(value as number) ?? ''}
            onChange={(e) =>
              onChange(e.target.value === '' ? null : Number(e.target.value))
            }
            style={{ width: '100%' }}
          />
        </label>
      );
    default:
      return (
        <label>
          {info.name}
          <TextInput
            aria-label={info.name}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            list={suggestions ? `suggest-${info.name}` : undefined}
            autoComplete={suggestions ? 'off' : undefined}
            style={{ width: '100%' }}
          />
          {suggestions && (
            <datalist id={`suggest-${info.name}`}>
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          )}
        </label>
      );
  }
};

/**
 * Component for the art lab page. It looks up a card by id or name, allows the
 * user to edit its art and Airtable row, and shows the current and final
 * images for comparison.
 */
export const ArtLab = ({ id }: { id: string }) => {
  const [card, setCard] = useState<CardResponse | null>(null);
  const [edits, setEdits] = useState<Fields>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [masterUrl, setMasterUrl] = useState<string | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [focus, setFocus] = useState<Record<ArtKind, Focus>>({
    card: { ...DEFAULT_FOCUS },
    deck: { ...DEFAULT_FOCUS },
    minion: { ...DEFAULT_FOCUS },
  });
  const [on, setOn] = useState<Record<ArtKind, boolean>>({
    card: true,
    deck: true,
    minion: true,
  });

  const [pull, setPull] = useState(true);
  const [stamp, setStamp] = useState(Date.now());

  const loadMaster = useCallback(
    () => setMasterUrl(`/api/art-lab/master?id=${id}&t=${Date.now()}`),
    [id],
  );

  // Load the card data from the server when the id changes. Reset the state to
  // clear any previous card data, edits, master URL, and size. If the card has
  // a master picture, load it as well.
  useEffect(() => {
    setCard(null);
    setEdits({});
    setMasterUrl(null);
    setSize(null);
    api(`/api/art-lab/card?id=${id}`).then(
      (c: CardResponse) => {
        setCard(c);
        if (c.hasMaster) loadMaster();
      },
      (e) => setMsg(`Could not load ${id}: ${e.message}`),
    );
  }, [id, loadMaster]);

  // Load the master picture and get its natural size when the master URL
  // changes. If the image fails to load, set an error message.
  useEffect(() => {
    if (!masterUrl) return;
    const img = new Image();
    img.onload = () => setSize({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => setMsg('The master picture would not load');
    img.src = masterUrl;
  }, [masterUrl]);

  /**
   * Run a job with a label, showing a busy indicator and a message. If the job
   * succeeds, show its result; if it fails, show the error message. This is
   * used
   * for uploading the master picture and saving edits to Airtable.
   */
  const run = async (label: string, job: () => Promise<string>) => {
    setBusy(true);
    setMsg(`${label} ...`);

    try {
      setMsg(await job());
    } catch (e) {
      setMsg(`${label} failed: ${(e as Error).message}`);
    }

    setBusy(false);
  };

  /**
   * Upload a master picture to the server. The file is sent to the API route
   * for saving it in art-inbox/. After the upload, the master URL is reloaded
   * to show the new image.
   */
  const upload = (file: File) => {
    return run('Uploading master', async () => {
      const ext = (file.name.split('.').pop() || 'png').toLowerCase();
      const r = await api(`/api/art-lab/master?id=${id}&ext=${ext}`, {
        method: 'POST',
        body: file,
      });

      loadMaster();
      return `Saved ${r.saved} (${r.kb} KB)`;
    });
  };

  /**
   * Split the card id into its set and number parts. The id is expected to be
   * in the format "SET_NUM", where SET is the set code (e.g., "CORE") and NUM
   * is the card number (e.g., "122"). This is used to construct the file URLs
   * for the images.
   */
  const [set, num] = id.split('_');

  /**
   * URL of the file the game reads for this card, with a timestamp to
   * bust the cache when it changes.
   */
  const fileUrl = (kind: ArtKind) => {
    return `/images/sets/SET_${set}/${num}-${OUTPUTS[kind].suffix}.jpg?t=${stamp}`;
  };

  /**
   * Value of a field: the edited one if it exists, otherwise the card's.
   */
  const value = (f: FieldInfo) => {
    return f.name in edits ? edits[f.name] : card?.fields[f.name];
  };

  const changed = Object.keys(edits);

  /**
   * Current value of a field: the edited one if it exists, otherwise the
   * card's.
   */
  const current = (name: string) => {
    return name in edits ? edits[name] : card?.fields[name];
  };

  /**
   * Typing an artist name that is already in the data also fills an empty URL
   * with the one it is usually credited with.
   */
  const change = (name: string, v: FieldValue) => {
    return setEdits((e) => {
      const next = { ...e, [name]: v };
      const known =
        name === 'artistName' && typeof v === 'string'
          ? card?.artists.urlsByName[v.trim()]?.[0]
          : undefined;

      if (known && !current('artistUrl')) {
        next.artistUrl = known;
      }

      return next;
    });
  };

  /**
   * URLs to offer: those used with the typed name first, then all the rest.
   */
  const urlSuggestions = (c: CardResponse) => {
    const artistName = String(current('artistName') ?? '').trim();
    const mine = c.artists.urlsByName[artistName] ?? [];
    return [...mine, ...c.artists.urls.filter((u) => !mine.includes(u))];
  };

  return (
    <main
      style={{
        height: '100vh',
        overflowY: 'auto',
        boxSizing: 'border-box',
        padding: '20px 24px 96px',
      }}
    >
      <CardLookup current={id} />

      <h1 style={{ margin: 0 }}>
        Art lab: {id}
        {card?.fields.name ? ` · ${card.fields.name}` : ''}
      </h1>

      <p style={{ opacity: 0.7, maxWidth: 760 }}>
        Local dev tool. Left: reframe the picture for each file the game reads.
        Right: the card&apos;s entry row in Airtable; only the fields you change
        are sent.
      </p>

      {msg && (
        <p role="status" style={{ fontWeight: 600 }}>
          {msg}
        </p>
      )}

      <div
        style={{
          display: 'flex',
          gap: 24,
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}
      >
        <section style={{ flex: '1 1 560px', minWidth: 0 }}>
          <h2>Images</h2>
          <FinalCard id={id} />
          <CurrentArt
            urls={{
              card: fileUrl('card'),
              deck: fileUrl('deck'),
              minion: fileUrl('minion'),
            }}
          />

          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) upload(f);
            }}
            style={{
              display: 'block',
              border: '2px dashed #888',
              padding: 14,
              marginBottom: 12,
              textAlign: 'center',
            }}
          >
            Drop a master picture here, or choose one:{' '}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
            />
            <div style={{ fontSize: 12, opacity: 0.7 }}>
              {masterUrl && size
                ? `Master in art-inbox/: ${size.w} x ${size.h}`
                : 'No master in art-inbox/ yet'}
            </div>
          </label>

          {masterUrl && size && (
            <>
              {KINDS.map((k) => (
                <CropPanel
                  key={k}
                  kind={k}
                  src={masterUrl}
                  size={size}
                  focus={focus[k]}
                  onFocus={(f) => setFocus((o) => ({ ...o, [k]: f }))}
                  current={fileUrl(k)}
                  on={on[k]}
                  onOn={(v) => setOn((o) => ({ ...o, [k]: v }))}
                />
              ))}
              <Button
                variant="primary"
                disabled={busy || !KINDS.some((k) => on[k])}
                onClick={() =>
                  run('Writing images', async () => {
                    const r = await post('/api/art-lab/render', {
                      id,
                      focus: Object.fromEntries(
                        KINDS.filter((k) => on[k]).map((k) => [k, focus[k]]),
                      ),
                    });
                    setStamp(Date.now());
                    return `Wrote ${r.written.map((w: { file: string; kb: number }) => `${w.file} (${w.kb} KB)`).join(', ')}`;
                  })
                }
              >
                Write images
              </Button>
            </>
          )}
        </section>
        <section style={{ flex: '1 1 380px', minWidth: 0 }}>
          <h2>Airtable Card Entry</h2>
          {!card ? (
            <p>Loading ...</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {LOCKED.filter((n) => n in card.fields).map((n) => (
                <div key={n} style={{ opacity: 0.7 }}>
                  {n}: {String(card.fields[n])} <small>(locked)</small>
                </div>
              ))}

              {card.schema.map((f) => (
                <div
                  key={f.name}
                  style={
                    f.name in edits
                      ? { borderLeft: '3px solid #d9a400', paddingLeft: 8 }
                      : undefined
                  }
                >
                  <FieldEditor
                    info={f}
                    value={value(f)}
                    onChange={(v) => change(f.name, v)}
                    suggestions={
                      f.name === 'artistName'
                        ? card.artists.names
                        : f.name === 'artistUrl'
                          ? urlSuggestions(card)
                          : undefined
                    }
                  />
                </div>
              ))}

              <Checkbox checked={pull} onChange={setPull}>
                After saving, pull Airtable into data/ (runs npm run airtable)
              </Checkbox>

              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  variant="primary"
                  disabled={busy || !changed.length}
                  onClick={() =>
                    run('Saving to Airtable', async () => {
                      const r = await post('/api/art-lab/card', {
                        id,
                        fields: edits,
                        pull,
                      });
                      setCard(
                        (c) => c && { ...c, fields: { ...c.fields, ...edits } },
                      );
                      setEdits({});
                      return `Saved ${r.saved.join(', ')} to Airtable${r.pulled ? ' and refreshed data/' : ''}`;
                    })
                  }
                >
                  Save{' '}
                  {changed.length
                    ? `${changed.length} change${changed.length > 1 ? 's' : ''}`
                    : 'fields'}{' '}
                  to Airtable
                </Button>
                <Button disabled={!changed.length} onClick={() => setEdits({})}>
                  Discard
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
