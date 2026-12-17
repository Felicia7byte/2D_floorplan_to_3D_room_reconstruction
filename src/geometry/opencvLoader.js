export function loadOpenCV() {
    return new Promise((resolve, reject) => {
        if (window.cv?.Mat) {
            resolve(window.cv);
            return;
        }

        const script = document.createElement("script");

        script.src =
            "https://docs.opencv.org/4.x/opencv.js";

        script.async = true;

        script.onload = () => {
            const check = () => {
                if (window.cv?.Mat) {
                    resolve(window.cv);
                } else {
                    setTimeout(check, 50);
                }
            };

            check();
        };

        script.onerror = () => {
            reject(new Error("Failed to load OpenCV.js"));
        };

        document.head.appendChild(script);
    });
}