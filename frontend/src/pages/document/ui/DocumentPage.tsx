import Markdown from "react-markdown";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/shared/config";
import styles from "./DocumentPage.module.css";

// Файл content/<slug>.md автоматически доступен по /documents/<slug>.
const documents = import.meta.glob<string>("../content/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

export function DocumentPage() {
  const { slug = "" } = useParams();
  const document = documents[`../content/${slug}.md`];

  return (
    <article className={styles.document}>
      {document === undefined ? (
        <>
          <h1>Документ не найден</h1>
          <p>Проверьте адрес страницы или <Link to={ROUTES.home}>вернитесь на главную</Link>.</p>
        </>
      ) : (
        <Markdown skipHtml>{document}</Markdown>
      )}
    </article>
  );
}
