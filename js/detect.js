window.onload = async () => {

  await faceapi.nets.tinyFaceDetector.loadFromUri("models")
  await faceapi.nets.faceLandmark68Net.loadFromUri("models")
  await faceapi.nets.faceRecognitionNet.loadFromUri("models")

  console.log("Models loaded")

  let faceMatcher = null;

  const stored = localStorage.getItem("registeredFaces");
  if (stored) {
    const descriptors = JSON.parse(stored).map(arr => new Float32Array(arr));
    const labeledDescriptors = new faceapi.LabeledFaceDescriptors("student", descriptors);
    faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, 0.3);
    document.getElementById('status').textContent = "Status: Face Already Registered";
  } else {
    document.getElementById('status').textContent = "Status: Not Registered";
  }

  document.getElementById('registerFace').addEventListener('click', async () => {
    document.getElementById('status').textContent = "Status: Registering...";
    const descriptors = [];
    for (let i = 0; i < 5; i++) {
      const detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
      if (detection) {
        descriptors.push(detection.descriptor);
      } else {
        alert("No face detected during registration");
        document.getElementById('status').textContent = "Status: Not Registered";
        return;
      }
      if (i < 4) await new Promise(resolve => setTimeout(resolve, 300));
    }
    const labeledDescriptors = new faceapi.LabeledFaceDescriptors("student", descriptors);
    faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, 0.3);
    localStorage.setItem("registeredFaces", JSON.stringify(descriptors.map(d => Array.from(d))));
    document.getElementById('status').textContent = "Status: Face Registered";
  });

  document.getElementById('resetFace').addEventListener('click', () => {
    localStorage.removeItem("registeredFaces");
    faceMatcher = null;
    document.getElementById('status').textContent = "Status: Face Data Cleared";
  });

  video.addEventListener("play", () => {

    const canvas = faceapi.createCanvasFromMedia(video)
    document.querySelector('.video-container').append(canvas)

    const displaySize = {
      width: video.width,
      height: video.height
    }

    faceapi.matchDimensions(canvas, displaySize)

    setInterval(async () => {

      const detections = await faceapi.detectAllFaces(
        video,
        new faceapi.TinyFaceDetectorOptions()
      ).withFaceLandmarks().withFaceDescriptors()

      const resized = faceapi.resizeResults(detections, displaySize)

      canvas.getContext("2d").clearRect(0,0,canvas.width,canvas.height)

      faceapi.draw.drawDetections(canvas,resized)

      if (detections.length === 1) {
        if (faceMatcher) {
          const result = faceMatcher.findBestMatch(detections[0].descriptor);
          const confidence = Math.max(0, (1 - result.distance) * 100);
          if (result.label === "student") {
            document.getElementById('status').textContent = "Status: Identity Verified (" + Math.round(confidence) + "%)";
          } else {
            document.getElementById('status').textContent = "Status: Face Mismatch (" + Math.round(confidence) + "%)";
          }
        } else {
          document.getElementById('status').textContent = "Status: Not Registered";
        }
      } else if (detections.length > 1) {
        document.getElementById('status').textContent = "Warning: Multiple Faces Detected";
      } else {
        document.getElementById('status').textContent = "Warning: Face Not Visible";
      }

      // Update monitoring panel
      document.getElementById('facesDetected').textContent = detections.length;

      const statusText = document.getElementById('status').textContent;
      if (statusText.includes("Verified")) {
        document.getElementById('studentStatus').textContent = "Verified";
        document.getElementById('studentStatus').style.color = "green";
      } else if (statusText.includes("Mismatch")) {
        document.getElementById('studentStatus').textContent = "Mismatch";
        document.getElementById('studentStatus').style.color = "red";
      } else if (statusText.includes("Warning")) {
        document.getElementById('studentStatus').textContent = "Warning";
        document.getElementById('studentStatus').style.color = "yellow";
      } else {
        document.getElementById('studentStatus').textContent = "Not Verified";
        document.getElementById('studentStatus').style.color = "yellow";
      }

    },100)

  })

}