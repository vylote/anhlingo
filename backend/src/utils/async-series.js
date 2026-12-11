function mapSeries(items, iteratee) {
  return Array.from(items).reduce((previous, item, index) => previous.then(async results => {
    results.push(await iteratee(item, index));
    return results;
  }), Promise.resolve([]));
}
module.exports = { mapSeries };
