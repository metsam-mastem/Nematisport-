import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase } from "./local-db.mjs";
import {
  createCatalogImportQueueEntry,
  listCatalogImportQueue,
  transitionCatalogImportQueueEntry
} from "./catalog-import-queue-store.mjs";

const directory = mkdtempSync(join(tmpdir(),"catalog-import-queue-"));
const filename = join(directory,"queue.sqlite");
const draft = { code:"TEST-001", title:"Unverified sample" };
const manifest = { files:[], source:"fixture" };
const now = "2027-01-01T00:00:00.000Z";
try {
  const created = await createCatalogImportQueueEntry(draft,manifest,{
    filename,actorId:"admin:test",sourceRef:"fixture://catalog/test-001",now
  });
  assert.equal(created.created,true);
  assert.equal(created.item.state,"imported");
  assert.equal(created.item.revision,1);

  const duplicate = await createCatalogImportQueueEntry(draft,manifest,{
    filename,actorId:"admin:other",sourceRef:"fixture://catalog/test-001",now
  });
  assert.equal(duplicate.created,false);
  assert.equal(duplicate.item.id,created.item.id);
  assert.equal((await listCatalogImportQueue({filename})).length,1);

  const reviewed = await transitionCatalogImportQueueEntry(created.item.id,"needs_review",{
    filename,actorId:"admin:test",expectedRevision:1,now:"2027-01-01T00:01:00.000Z"
  });
  assert.equal(reviewed.state,"needs_review");
  assert.equal(reviewed.revision,2);
  await assert.rejects(
    transitionCatalogImportQueueEntry(created.item.id,"verified",{
      filename,actorId:"admin:test",expectedRevision:1
    }),
    /catalog_import_revision_conflict/
  );

  const db = (await import("./local-db.mjs")).openLocalDatabase(filename);
  assert.throws(() => db.prepare("UPDATE catalog_import_queue_events SET note='tampered'").run(),/catalog_import_event_immutable/);
  assert.throws(() => db.prepare("DELETE FROM catalog_import_queue_events").run(),/catalog_import_event_immutable/);
  const events = db.prepare("SELECT revision,from_state,to_state FROM catalog_import_queue_events WHERE queue_id=? ORDER BY revision").all(created.item.id);
  assert.deepEqual(events.map((event)=>[event.revision,event.from_state,event.to_state]),[
    [1,null,"imported"],[2,"imported","needs_review"]
  ]);
  process.stdout.write("catalog import queue persistence: PASS\n");
} finally {
  closeLocalDatabase(filename);
  rmSync(directory,{recursive:true,force:true});
}
