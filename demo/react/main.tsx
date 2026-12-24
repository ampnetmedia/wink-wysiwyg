import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { WinkEditor } from "@ampnet/wink-wysiwyg/react";
import "@ampnet/wink-wysiwyg/style.css";

function Demo() {
  const [html, setHtml] = useState("<p>Hello from React.</p>");
  const [editable, setEditable] = useState(true);

  return (
    <main style={{ maxWidth: 760, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Wink in React</h1>
      <WinkEditor
        value={html}
        onChange={setHtml}
        editable={editable}
        theme="auto"
        mentions
        hashtags
      />
      <p>
        <button onClick={() => setHtml("")}>Clear</button>{" "}
        <button onClick={() => setEditable(!editable)}>
          {editable ? "Lock" : "Unlock"}
        </button>
      </p>
      <pre data-testid="output" style={{ whiteSpace: "pre-wrap" }}>
        {html}
      </pre>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<StrictMode><Demo /></StrictMode>);
