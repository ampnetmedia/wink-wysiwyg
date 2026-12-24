import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { WinkEditor } from "@ampnet/wink-wysiwyg/react";
import "@ampnet/wink-wysiwyg/style.css";

function Page() {
  const [markdown, setMarkdown] = useState("* Hello");
  return (
    <>
      <WinkEditor format="markdown" value={markdown} onChange={setMarkdown} />
      <pre data-testid="output">{markdown}</pre>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<StrictMode><Page /></StrictMode>);
