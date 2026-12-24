"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createWink } from "./create-wink.js";
import type { Wink, WinkOptions } from "./types.js";

export type { Wink, WinkOptions };

export interface WinkEditorProps extends Omit<WinkOptions, "content"> {
  /** Current text, in the chosen `format`. Pair it with `onChange`, as with a React input. */
  value?: string;
  /** Starting text, when you do not need to control the value. */
  defaultValue?: string;
  className?: string;
}

/**
 * Wink as a React component. The server renders an empty box and the editor
 * starts in the browser, so no framework setting is needed.
 *
 * `value`, `editable`, `theme` and the callbacks can change at any time. Other
 * props are read once. Change `key` to apply new ones.
 */
export const WinkEditor = forwardRef<Wink | null, WinkEditorProps>(
  function WinkEditor(props, ref) {
    const { value, editable = true, theme = "light", className } = props;
    const host = useRef<HTMLDivElement>(null);
    const latest = useRef(props);
    const [wink, setWink] = useState<Wink | null>(null);

    useEffect(() => {
      latest.current = props;
    });

    useEffect(() => {
      if (!host.current) return;
      const { value, defaultValue, mentions, hashtags, onImageUpload, ...options } =
        latest.current;

      // Callbacks are looked up when they run, so they always see current state.
      const instance = createWink(host.current, {
        ...options,
        content: value ?? defaultValue,
        onChange: (newValue) => latest.current.onChange?.(newValue),
        onImageUpload:
          onImageUpload &&
          ((file) => (latest.current.onImageUpload ?? onImageUpload)(file)),
        mentions:
          typeof mentions === "object"
            ? {
                suggest:
                  mentions.suggest &&
                  ((query, signal) =>
                    optionsOf(latest.current.mentions)?.suggest?.(query, signal) ?? []),
                onClick: (handle) =>
                  optionsOf(latest.current.mentions)?.onClick?.(handle),
              }
            : mentions,
        hashtags:
          typeof hashtags === "object"
            ? { onClick: (tag) => optionsOf(latest.current.hashtags)?.onClick?.(tag) }
            : hashtags,
      });
      setWink(instance);

      return () => {
        instance.destroy();
        setWink(null);
      };
    }, []);

    useImperativeHandle<Wink | null, Wink | null>(ref, () => wink, [wink]);

    useEffect(() => {
      if (wink && value !== undefined && value !== wink.getValue()) {
        wink.setContent(value);
      }
    }, [wink, value]);

    useEffect(() => wink?.setEditable(editable), [wink, editable]);
    useEffect(() => wink?.setTheme(theme), [wink, theme]);

    return <div ref={host} className={className} />;
  },
);

function optionsOf<Options extends object>(
  option: boolean | Options | undefined,
): Options | undefined {
  return typeof option === "object" ? option : undefined;
}
