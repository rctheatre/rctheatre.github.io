(() => {
  'use strict';

  // Browsers cannot list a static site's directory, so keep this photo list in sync
  // with images/show-images. 30.jpg is the fixed lead image's original.
  const photos = [
    "1.jpg",
    "10.jpg",
    "11.jpg",
    "12.jpg",
    "13.jpg",
    "14.jpg",
    "15.png",
    "16.jpeg",
    "16.jpg",
    "17.jpeg",
    "17.jpg",
    "18.jpg",
    "19.jpg",
    "2.jpg",
    "20.jpg",
    "21.jpg",
    "22.jpg",
    "23.jpeg",
    "23.jpg",
    "24.jpeg",
    "24.jpg",
    "25.jpeg",
    "25.jpg",
    "26.jpg",
    "27.jpeg",
    "27.jpg",
    "28.jpg",
    "29.jpeg",
    "29.jpg",
    "3.jpg",
    "31.jpg",
    "4.jpg",
    "42.jpeg",
    "43.jpeg",
    "44.jpeg",
    "5.jpeg",
    "5.jpg",
    "50.jpeg",
    "54.jpeg",
    "6.jpg",
    "7.jpeg",
    "7.jpg",
    "8.jpg",
    "9.jpg",
    "EX9A5670.jpg",
    "EX9A5750.jpg"
];
  const images = document.querySelectorAll('[data-community-cell] img');

  // Partially shuffle to select distinct photos for the available slots.
  images.forEach((image, index) => {
    if (index >= photos.length) return;
    const selected = index + Math.floor(Math.random() * (photos.length - index));
    [photos[index], photos[selected]] = [photos[selected], photos[index]];
    image.src = `images/show-images/${photos[index]}`;
    image.alt = 'A scene from a Rexburg Community Theatre production';
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
    image.removeAttribute('width');
    image.removeAttribute('height');
    image.removeAttribute('class');
  });
})();
