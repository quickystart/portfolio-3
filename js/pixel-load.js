// Use global GSAP/ScrollTrigger loaded via CDN
const { gsap } = window;
const { ScrollTrigger } = window;

if (gsap && ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
}

export class PixelCard {
  constructor(cardEl) {
    this.DOM = {
      el: cardEl.closest('.ids__sequence-item--feature') || cardEl,
      figure: cardEl.querySelector('.moc-card__figure'),
      img: cardEl.querySelector('.moc-card__figure img'),
      body: cardEl.querySelector('.moc-card__body')
    };

    if (!this.DOM.figure || !this.DOM.img) {
      return;
    }

    this.DOM.img.style.display = 'none';

    this.imageSrc = this.DOM.img.src;
    this.pxFactorValues = [1, 2, 5, 10, 15, 20, 30, 40, 60, 80, 100];
    this.pxIndex = 0;
    this.isAnimating = false;
    this.hasAnimated = false;
    this.canvas = null;
    this.ctx = null;
    this.img = null;
    this.imgRatio = 1;

    this.init();
  }

  init() {
    this.createCanvas();
    this.loadImage();
  }

  createCanvas() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'pixel-canvas';
    this.DOM.figure.style.position = 'relative';
    this.DOM.figure.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.canvas.width = 100;
    this.canvas.height = 100;
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, 100, 100);
    for (let x = 0; x < 100; x += 20) {
      for (let y = 0; y < 100; y += 20) {
        this.ctx.fillStyle = `rgb(${30 + Math.random() * 40}, ${30 + Math.random() * 40}, ${30 + Math.random() * 40})`;
        this.ctx.fillRect(x, y, 20, 20);
      }
    }
  }

  loadImage() {
    this.img = new Image();
    this.img.src = this.imageSrc;
    this.img.onload = () => {
      this.imgRatio = this.img.width / this.img.height;
      this.setCanvasSize();
      this.render(this.pxFactorValues[0]);
      this.initScrollTrigger();
      this.initResize();
    };
  }

  initResize() {
    window.addEventListener('resize', () => {
      this.setCanvasSize();
      this.render(this.pxFactorValues[this.pxIndex]);
    });
  }

  setCanvasSize() {
    const rect = this.DOM.figure.getBoundingClientRect();
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
  }

  render(pxFactor) {
    const w = this.canvas.width;
    const h = this.canvas.height;

    let newWidth = w;
    let newHeight = h;
    let newX = 0;
    let newY = 0;

    if (newWidth / newHeight > this.imgRatio) {
      newHeight = Math.round(w / this.imgRatio);
    } else {
      newWidth = Math.round(h * this.imgRatio);
      newX = (w - newWidth) / 2;
    }

    const size = pxFactor * 0.01;

    this.ctx.mozImageSmoothingEnabled = size === 1;
    this.ctx.webkitImageSmoothingEnabled = size === 1;
    this.ctx.imageSmoothingEnabled = size === 1;

    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(this.img, 0, 0, w * size, h * size);
    this.ctx.drawImage(
      this.canvas,
      0, 0, w * size, h * size,
      newX, newY, newWidth, newHeight
    );
  }

  initScrollTrigger() {
    ScrollTrigger.create({
      trigger: this.DOM.el,
      start: 'top 60%',
      onEnter: () => {
        this.animateIn();
      },
      onEnterBack: () => {
        this.animateIn();
      },
      once: false
    });
  }

  animateIn() {
    if (this.isAnimating || this.hasAnimated) return;
    this.isAnimating = true;
    this.animatePixels();
  }

  animatePixels() {
    if (this.pxIndex < this.pxFactorValues.length) {
      const delays = [64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64];
      const delay = delays[this.pxIndex] || 20;

      setTimeout(() => {
        this.render(this.pxFactorValues[this.pxIndex]);
        this.pxIndex++;
        this.animatePixels();
      }, delay);
    } else {
      this.pxIndex = this.pxFactorValues.length - 1;
      this.isAnimating = false;
      this.hasAnimated = true;
    }
  }
}

class PixelButton {
  constructor(imgEl, triggerEl) {
    this.imgEl = imgEl;
    this.triggerEl = triggerEl;
    this.imageSrc = imgEl.src;
    this.pxFactorValues = [1, 2, 5, 10, 15, 20, 30, 40, 60, 80, 100];
    this.pxIndex = 0;
    this.isAnimating = false;
    this.hasAnimated = false;
    this.canvas = null;
    this.ctx = null;
    this.img = null;
    this.imgRatio = 1;

    const parent = imgEl.parentElement;
    parent.style.position = 'relative';
    imgEl.style.display = 'none';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'pixel-canvas';
    parent.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = 66;
    this.canvas.height = 66;

    this.img = new Image();
    this.img.src = this.imageSrc;
    this.img.onload = () => {
      this.imgRatio = this.img.width / this.img.height;
      this.render(this.pxFactorValues[0]);
      if (ScrollTrigger) {
        ScrollTrigger.create({
          trigger: triggerEl,
          start: 'top 60%',
          onEnter: () => this.animateIn(),
          onEnterBack: () => this.animateIn(),
          once: false
        });
      }
    };
  }
  render(pxFactor) {
    const w = 66, h = 66;
    const size = pxFactor * 0.01;
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.mozImageSmoothingEnabled = size === 1;
    this.ctx.webkitImageSmoothingEnabled = size === 1;
    this.ctx.imageSmoothingEnabled = size === 1;
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(this.img, 0, 0, w * size, h * size);
    this.ctx.drawImage(this.canvas, 0, 0, w * size, h * size, 0, 0, w, h);
  }
  animateIn() {
    if (this.isAnimating || this.hasAnimated) return;
    this.isAnimating = true;
    this.animatePixels();
  }
  animatePixels() {
    if (this.pxIndex < this.pxFactorValues.length) {
      const delays = [64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64];
      const delay = delays[this.pxIndex] || 20;
      setTimeout(() => {
        this.render(this.pxFactorValues[this.pxIndex]);
        this.pxIndex++;
        this.animatePixels();
      }, delay);
    } else {
      this.pxIndex = this.pxFactorValues.length - 1;
      this.isAnimating = false;
      this.hasAnimated = true;
    }
  }
}

export function initPixelCards() {
  const cards = document.querySelectorAll('.ids__sequence-item--feature .moc-card--feature');
  cards.forEach(card => {
    new PixelCard(card);
    const btnImg = card.querySelector('.moc-card__button img');
    if (btnImg) new PixelButton(btnImg, card);
  });
}
