import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import HomePage from "../../src/app/page";

it("renders the foundation screen with a main landmark and a top-level heading", () => {
  const markup = renderToStaticMarkup(<HomePage />);

  expect(markup).toMatch(/^<main\b[^>]*>.*<h1\b[^>]*>VerificaMente<\/h1>.*<\/main>$/);
});
