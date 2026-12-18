document.querySelector('#copy').addEventListener('click', async () => {
 const note = document.querySelector('#note');
 const msg = document.querySelector('#msg');
 try {
   await navigator.clipboard.writeText(note.value);
   msg.textContent = '복사했습니다.';
 } catch {
   note.focus();
   note.select();
   msg.textContent = '선택된 내용을 직접 복사하세요.';
 }
});
