const table = document.querySelector('#product-table');
const copyButton = document.querySelector('#copy-table');
const copyStatus = document.querySelector('#copy-status');

if (navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const rows = Array.from(table.rows, (row) =>
      Array.from(row.cells, (cell) => cell.textContent.trim()).join('\t'),
    );
    try {
      await navigator.clipboard.writeText(rows.join('\n'));
      copyStatus.textContent = '表をコピーしました。Excelに貼り付けて使えます。';
    } catch {
      copyStatus.textContent = 'クリップボードにアクセスできませんでした。CSVをダウンロードできます。';
    }
  });
}
