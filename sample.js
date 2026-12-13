// 作例の台帳の下書きと連絡先のコピー。表・コピー・CSVは同じ8行（見出し＋7項目）。JSが無くても表・CSV・アドレスはそのまま読める。
(() => {
  'use strict';

  const canUseClipboard = () =>
    Boolean(window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText);

  // 対象の中身を選択状態にして、手動のコピー（Ctrl+C / ⌘+C）に回す
  const selectContents = (node) => {
    const selection = window.getSelection && window.getSelection();
    if (!selection || !document.createRange) return false;
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  };

  const setupCopy = ({ button, target, status, getText, done, fallback }) => {
    if (!button || !target || !status) return;
    button.hidden = false;
    button.addEventListener('click', async () => {
      status.textContent = '';
      try {
        if (!canUseClipboard()) throw new Error('clipboard unavailable');
        await navigator.clipboard.writeText(getText());
        status.textContent = done;
      } catch (error) {
        selectContents(target);
        status.textContent = fallback;
      }
    });
  };

  // 台帳の下書き：見出し行を含む全行をタブ区切りにする（Excelに貼ると列が分かれる）
  const table = document.getElementById('product-table');
  setupCopy({
    button: document.getElementById('copy-table'),
    target: table,
    status: document.getElementById('copy-status'),
    getText: () =>
      Array.from(table.tHead.rows)
        .concat(Array.from(table.tBodies[0].rows))
        .map((row) => Array.from(row.cells, (cell) => cell.textContent.trim()).join('\t'))
        .join('\n'),
    done: '表をコピーしました。Excelのセルに貼り付けると3列に分かれます。',
    fallback: '自動でコピーできなかったため、表を選択しました。Ctrl+C（Macは⌘+C）でコピーするか、CSVをダウンロードしてください。',
  });

  // 連絡先：メールソフトが開かない人のためのアドレスのコピー
  const address = document.getElementById('contact-address');
  setupCopy({
    button: document.getElementById('copy-address'),
    target: address,
    status: document.getElementById('address-status'),
    getText: () => address.textContent.trim(),
    done: 'アドレスをコピーしました。お使いのメールの宛先に貼り付けてください。',
    fallback: '自動でコピーできなかったため、アドレスを選択しました。Ctrl+C（Macは⌘+C）でコピーしてください。',
  });
})();
