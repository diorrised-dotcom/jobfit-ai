const $ = (id) => document.getElementById(id);

function fill(listId, items) {
  const list = $(listId);
  list.replaceChildren(
    ...(items || []).map((text) => {
      const li = document.createElement("li");
      li.textContent = text; // textContent, never innerHTML: AI output is untrusted
      return li;
    })
  );
}

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = $("go");
  button.disabled = true;
  $("status").textContent = "Reading the advert…";
  $("result").hidden = true;

  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ job: $("job").value, skills: $("skills").value }),
    });
    const data = await res.json().catch(() => ({ error: "Unexpected server response." }));
    if (!res.ok || data.error) throw new Error(data.error || "Something went wrong.");

    $("score").textContent = Math.max(0, Math.min(100, Number(data.score) || 0));
    $("summary").textContent = data.summary || "";
    fill("matches", data.matches);
    fill("gaps", data.gaps);
    fill("pitch", data.pitch);
    $("result").hidden = false;
    $("status").textContent = "";
  } catch (err) {
    $("status").textContent = err.message;
  } finally {
    button.disabled = false;
  }
});
