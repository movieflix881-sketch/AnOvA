import fs from 'fs';

const arr = JSON.parse(fs.readFileSync("nuxt_dump.json", "utf8"));

function resolveVal(val) {
  if (typeof val === 'number' && val >= 0 && val < arr.length) {
    return arr[val];
  }
  return val;
}

console.log("Looking for seasons / epList in Nuxt array...");
arr.forEach((item, idx) => {
  if (typeof item === 'object' && item !== null) {
    if (item.seasons || item.epList || item.ep || item.maxEp) {
      console.log(`\nIndex ${idx}:`);
      console.log("Raw object:", item);
      if (item.seasons) {
        console.log("Resolved seasons:", resolveVal(item.seasons));
      }
      if (item.epList) {
        console.log("Resolved epList:", resolveVal(item.epList));
      }
    }
  }
});
