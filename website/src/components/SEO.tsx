
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const siteUrl = "https://paisakeeper.vercel.app";

const pageMetadata: Record<string, { title: string; description: string }> = {
  "/": {
    title: "PaisaKeeper | Expense Tracker & Personal Finance App",
    description:
      "PaisaKeeper helps you track expenses, manage income, plan budgets and stay on top of bills. A simple personal finance app built by Praveenkanth G."
  },
  "/features": {
  title: "Features | PaisaKeeper Expense Tracker",
  description:
    "Explore PaisaKeeper features for tracking expenses, managing income, organizing budgets and handling bill reminders."
},
  "/privacy": {
    title: "Privacy Policy | PaisaKeeper",
    description:
      "Read the PaisaKeeper privacy policy to understand how the app handles your personal finance data, backups and privacy."
  },
  "/terms": {
    title: "Terms & Conditions | PaisaKeeper",
    description:
      "Read the terms and conditions for using the PaisaKeeper personal expense tracker and finance management app."
  },
  "/support": {
    title: "Help & Support | PaisaKeeper",
    description:
      "Get help with PaisaKeeper, find support resources and report issues through the official GitHub repository."
  }
};

function setMeta(attribute: string, key: string, content: string) {
  let element = document.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.content = content;
}

export default function SEO() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page = pageMetadata[pathname] ?? {
      title: "Page Not Found | PaisaKeeper",
      description: "The requested PaisaKeeper page could not be found."
    };

    const canonicalUrl = `${siteUrl}${pathname}`;

    document.title = page.title;

    setMeta("name", "description", page.description);
    setMeta("name", "robots", "index, follow");
    setMeta("name", "author", "Praveenkanth G");

    setMeta("property", "og:type", "website");
    setMeta("property", "og:title", page.title);
    setMeta("property", "og:description", page.description);
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:site_name", "PaisaKeeper");

    setMeta("name", "twitter:card", "summary");
    setMeta("name", "twitter:title", page.title);
    setMeta("name", "twitter:description", page.description);

    let canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );

    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }

    canonical.href = canonicalUrl;
  }, [pathname]);

  return null;
}
