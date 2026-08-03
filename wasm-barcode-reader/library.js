mergeInto(LibraryManager.library, {
  js_output_result: function (symbol, data, polygon, polygon_size) {
    const downstreamProcessor = window.WASMBarcodeReaderGlobal?.processResult;
    if (downstreamProcessor == null)
      return;

    downstreamProcessor(symbol, data, polygon, polygon_size);
  }
});
