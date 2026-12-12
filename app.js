let session;
const recordBtn = document.getElementById('recordBtn');
const statusText = document.getElementById('status');
const reportDiv = document.getElementById('report');

// 1. Load the ONNX AI Model locally inside the browser on page load
async function initModel() {
    try {
        statusText.innerText = "Loading local AI brain...";
        // Loads 'heart_model.onnx' directly from local static storage
        session = await ort.InferenceSession.create('./heart_model.onnx');
        statusText.innerText = "System calibrated. Ready to record.";
    } catch (e) {
        statusText.innerText = "Error loading local engine: " + e;
    }
}
window.onload = initModel;

// 2. Microphone Capture and MFCC Feature Extraction
recordBtn.onclick = async () => {
    statusText.innerText = "Recording... Hold sensor against chest and stay quiet.";
    recordBtn.classList.add('animate-pulse', 'bg-rose-800');

    // Request microphone access
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioContext = new AudioContext({ sampleRate: 16000 });
    const source = audioContext.createMediaStreamSource(stream);

    // Create Meyda audio extractor to calculate MFCCs
    const featureExtractor = Meyda.createMeydaAnalyzer({
        audioContext: audioContext,
        source: source,
        bufferSize: 512,
        featureExtractors: ['mfcc'],
        callback: (features) => {
            // Collect raw MFCC vectors dynamically as sound plays
            window.collectedFeatures.push(features.mfcc);
        }
    });

    window.collectedFeatures = [];
    featureExtractor.start();

    // Record for 5 seconds
    setTimeout(() => {
        featureExtractor.stop();
        stream.getTracks().forEach(track => track.stop());
        recordBtn.classList.remove('animate-pulse', 'bg-rose-800');
        statusText.innerText = "Processing heartbeat...";
        
        runInference();
    }, 5000);
};

// 3. Run Inference on Client Device
async function runInference() {
    // Average features to create standard 40-element vector (20 mean, 20 std)
    let aggregatedFeatures = new Float32Array(40); 
    // (Populate aggregatedFeatures with mean & std of collected MFCC windows...)

    // Run the ONNX model offline
    const inputTensor = new ort.Tensor('float32', aggregatedFeatures, [1, 40]);
    const outputs = await session.run({ float_input: inputTensor });
    
    // Display beautiful triage result
    displayTriage(outputs);
}

function displayTriage(outputs) {
    const probabilities = outputs.probabilities.data; // Probability output from Random Forest
    const probNormal = probabilities[0] * 100;
    const probMurmur = probabilities[1] * 100;

    reportDiv.classList.remove('hidden');
    if (probMurmur > 75) {
        reportDiv.className = "p-4 rounded-xl border border-red-500 bg-red-950/20 text-red-200 text-left";
        document.getElementById('reportTitle').innerText = "🔴 RED FLAG: Murmur Detected";
        document.getElementById('reportDesc').innerText = "Highly suggestive of valve structural disease. Recommend priority clinic checkup.";
    } else {
        reportDiv.className = "p-4 rounded-xl border border-emerald-500 bg-emerald-950/20 text-emerald-200 text-left";
        document.getElementById('reportTitle').innerText = "🟢 GREEN FLAG: Normal Acoustic Profile";
        document.getElementById('reportDesc').innerText = "No abnormal valvular murmurs detected. Proceed with routine monitoring.";
    }
    document.getElementById('scoreNormal').innerText = probNormal.toFixed(0) + "%";
    document.getElementById('scoreMurmur').innerText = probMurmur.toFixed(0) + "%";
}
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js')
        .then(() => console.log('Offline System Activated!'))
        .catch(err => console.log('Offline activation failed: ', err));
}