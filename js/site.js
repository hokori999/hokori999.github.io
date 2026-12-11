(() => {
  "use strict";

  const link = document.querySelector("#repository");
  const { hostname, pathname } = window.location;
  const account = /^([a-z\d-]+)\.github\.io$/i.exec(hostname);
  if (!account) return;

  const owner = account[1];
  const first = pathname.split("/").filter(Boolean)[0];
  const repository = first && !first.endsWith(".html") ? first : hostname;
  link.href = `https://github.com/${owner}/${repository}`;
  link.lastElementChild.textContent = "Source repository";
})();
