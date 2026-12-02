function wordmark(ctx, text, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.font = '700 ' + size + 'px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function orbitalGrid(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  for (let i = 0; i < 6; i++) {
    ctx.moveTo(x + radius * Math.cos(i * Math.PI / 6), y + radius * Math.sin(i * Math.PI / 6));
    ctx.ellipse(x, y, radius, radius * .36, i * Math.PI / 6, 0, Math.PI * 2);
  }
  ctx.stroke();
}

export function makeStickerArtwork(brand, aspect) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 768;
  const h = canvas.height = Math.round(w / aspect);
  const ctx = canvas.getContext('2d');
  const blue = '#3923d4';
  const black = '#171622';
  const white = '#f9f8ff';
  const inset = 4;

  ctx.beginPath();
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, brand === 'vozduh' ? h / 2 : Math.min(42, h * .22));
  ctx.fillStyle = brand === 'iskro' || brand === 'kursor' ? black : brand === 'paketa' ? white : blue;
  ctx.fill();
  ctx.save();
  ctx.clip();

  if (brand === 'iskro') {
    ctx.strokeStyle = '#b7aaff';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) orbitalGrid(ctx, 71 + i * 55, h / 2, 39);
    wordmark(ctx, 'ИСКРО', 243, h / 2 + 3, 83, white);
    ctx.strokeStyle = '#7968ff';
    ctx.beginPath();
    ctx.moveTo(604, h * .71);
    ctx.lineTo(720, h * .29);
    ctx.stroke();
  } else if (brand === 'kursor') {
    wordmark(ctx, 'КУРСОР', 49, 102, 94, white);
    ctx.strokeStyle = '#b5a7ff';
    ctx.lineWidth = 4;
    orbitalGrid(ctx, 383, 420, 238);
    ctx.beginPath();
    ctx.moveTo(55, 177);
    ctx.lineTo(713, 177);
    ctx.moveTo(55, 679);
    ctx.lineTo(713, 679);
    ctx.stroke();
  } else if (brand === 'paketa') {
    wordmark(ctx, 'ПАКЕТА', 51, 101, 93, black);
    ctx.strokeStyle = blue;
    ctx.lineWidth = 36;
    ctx.beginPath();
    ctx.moveTo(245, 524);
    ctx.bezierCurveTo(340, 575, 420, 436, 518, 409);
    ctx.moveTo(519, 409);
    ctx.lineTo(438, 386);
    ctx.moveTo(519, 409);
    ctx.lineTo(477, 481);
    ctx.stroke();
    ctx.strokeStyle = '#6e5ee8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(110, 233, 548, 427, 85);
    ctx.roundRect(178, 297, 412, 299, 68);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#c9c4ff';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      for (let x = 35; x <= 227; x += 3) {
        const y = 40 + i * 11 + Math.sin(x / 26 + i * .2) * 13;
        if (x === 35) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    wordmark(ctx, 'ВОЗДУХ', 253, h / 2 + 3, 84, white);
  }
  ctx.restore();
  return canvas;
}

export function drawNameArtwork(canvas, text, aspect) {
  const width = canvas.width = 768;
  const height = canvas.height = Math.round(width / aspect);
  const ctx = canvas.getContext('2d');
  const shape = new Path2D();
  shape.roundRect(4, 4, width - 8, height - 8, height * .21);

  const foil = ctx.createLinearGradient(0, height, width, 0);
  foil.addColorStop(0, '#160e43');
  foil.addColorStop(.4, '#412187');
  foil.addColorStop(.64, '#4b40b2');
  foil.addColorStop(.82, '#755ac3');
  foil.addColorStop(1, '#281456');
  ctx.fillStyle = foil;
  ctx.fill(shape);
  ctx.strokeStyle = '#d8d0ff';
  ctx.lineWidth = 3;
  ctx.stroke(shape);

  ctx.textAlign = 'center';
  const size = Math.min(height * .53, width * .27);
  ctx.font = '700 ' + size + 'px Arial, sans-serif';
  let lines = [text];
  let textWidth = ctx.measureText(text).width;
  if (aspect < 1.4 && textWidth > width * .84) {
    const words = text.split(/\s+/);
    for (let split = 1; split < words.length; split++) {
      const top = words.slice(0, split).join(' ');
      const bottom = words.slice(split).join(' ');
      const widest = Math.max(ctx.measureText(top).width, ctx.measureText(bottom).width);
      if (widest < textWidth) {
        lines = [top, bottom];
        textWidth = widest;
      }
    }
  }
  const fittedSize = size * Math.min(1, width * .84 / textWidth);
  lines.forEach((line, index) => {
    const offset = (index - (lines.length - 1) / 2) * fittedSize * 1.06;
    wordmark(ctx, line, width / 2, height / 2 + offset, fittedSize, '#fff');
  });
}
