window.InitUserScripts = function()
{
var player = GetPlayer();
var object = player.object;
var once = player.once;
var addToTimeline = player.addToTimeline;
var setVar = player.SetVar;
var getVar = player.GetVar;
var update = player.update;
var pointerX = player.pointerX;
var pointerY = player.pointerY;
var showPointer = player.showPointer;
var hidePointer = player.hidePointer;
var slideWidth = player.slideWidth;
var slideHeight = player.slideHeight;
window.Script1 = function()
{
  if (window.storylineSpeechEngine) {
    console.log("Speech engine already active.");
} else {
    window.storylineSpeechEngine = true;

    var audioChunks = [];
    var mediaRecorder;
    var audioUrl;
    var recognition;
    var currentAudioObj = null;
    
    var audioCtx;
    var analyser;
    var dataArray;
    var animationId;

    // --- 1. SETUP LIVE-TYPING SPEECH TO TEXT ---
    var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true; // CRITICAL: This enables live typing

        recognition.onresult = function(event) {
            let finalTranscript = '';
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    interimTranscript += event.results[i][0].transcript;
                }
            }

            // PUSH TO STORYLINE IMMEDIATELY
            var player = GetPlayer();
            // This combines confirmed words + the words it's currently guessing
            player.SetVar("TextEntry1", finalTranscript + interimTranscript);
        };
    }

    // --- 2. THE CIRCLE ANIMATION ENGINE ---
    function animateCircle() {
        animationId = requestAnimationFrame(animateCircle);
        analyser.getByteFrequencyData(dataArray);
        let values = 0;
        for (let i = 0; i < dataArray.length; i++) { values += dataArray[i]; }
        let average = values / dataArray.length;

        let circleElement = document.querySelectorAll('[data-acc-text="VoiceCircle"]');
        if (circleElement.length > 0) {
            let scale = 1 + (average / 150); 
            circleElement[0].style.transform = `scale(${scale})`;
            circleElement[0].style.transition = "transform 0.05s ease-out";
        }
    }

    // --- 3. START RECORDING ---
    window.startStorylineRecording = function() {
        audioChunks = [];
        var player = GetPlayer();
        player.SetVar("IsRecording", true);
        player.SetVar("TextEntry1", ""); // Clear on start

        navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
            if(recognition) recognition.start();
            mediaRecorder = new MediaRecorder(stream);
            mediaRecorder.start();

            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            let source = audioCtx.createMediaStreamSource(stream);
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            dataArray = new Uint8Array(analyser.frequencyBinCount);
            source.connect(analyser);
            animateCircle();

            mediaRecorder.addEventListener("stop", () => {
                let blob = new Blob(audioChunks, { type: 'audio/mp3' });
                audioUrl = URL.createObjectURL(blob);
            });
            mediaRecorder.addEventListener("dataavailable", e => audioChunks.push(e.data));
        });
    };

    window.stopStorylineRecording = function() {
        GetPlayer().SetVar("IsRecording", false);
        if(recognition) recognition.stop();
        if(mediaRecorder) mediaRecorder.stop();
        if(animationId) cancelAnimationFrame(animationId);
        let circleElement = document.querySelectorAll('[data-acc-text="VoiceCircle"]');
        if (circleElement.length > 0) { circleElement[0].style.transform = `scale(1)`; }
    };

    window.playStorylinePlayback = function() {
        window.forceStopAudio();
        if (audioUrl) {
            currentAudioObj = new Audio(audioUrl);
            currentAudioObj.play();
        }
    };

    window.forceStopAudio = function() {
        if (currentAudioObj) {
            currentAudioObj.pause();
            currentAudioObj.currentTime = 0;
            currentAudioObj = null;
        }
    };
}
}

window.Script2 = function()
{
  window.forceStopAudio();
}

window.Script3 = function()
{
  window.stopStorylineRecording();
}

window.Script4 = function()
{
  window.stopStorylineRecording();
}

window.Script5 = function()
{
  window.playStorylinePlayback();
}

window.Script6 = function()
{
  window.startStorylineRecording();

}

window.Script7 = function()
{
  if (window.storylineSpeechEngine) {
    console.log("Speech engine already active.");
} else {
    window.storylineSpeechEngine = true;

    // GLOBAL VARIABLES
    var audioChunks = [];
    var mediaRecorder;
    var audioBlob;
    var audioUrl;
    var recognition;
    var currentAudioObj = null; // This is the key to stopping the audio

    // --- 1. SETUP SPEECH TO TEXT ---
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = true; 
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = function(event) {
            var finalTranscript = '';
            for (var i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                }
            }
            if (finalTranscript.length > 0) {
                GetPlayer().SetVar("TextEntry", finalTranscript); 
            }
        };
    }

    // --- 2. START RECORDING ---
    window.startStorylineRecording = function() {
        audioChunks = [];
        GetPlayer().SetVar("IsRecording", true);

        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(stream => {
                if(recognition) recognition.start();
                mediaRecorder = new MediaRecorder(stream);
                mediaRecorder.start();

                mediaRecorder.addEventListener("dataavailable", event => {
                    audioChunks.push(event.data);
                });

                mediaRecorder.addEventListener("stop", () => {
                    audioBlob = new Blob(audioChunks, { type: 'audio/mp3' });
                    audioUrl = URL.createObjectURL(audioBlob);
                });
            }).catch(err => {
                console.error("Mic access denied or error:", err);
                GetPlayer().SetVar("IsRecording", false);
            });
    };

    // --- 3. STOP RECORDING ---
    window.stopStorylineRecording = function() {
        GetPlayer().SetVar("IsRecording", false);
        if(recognition) recognition.stop();
        if(mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
        }
    };

    // --- 4. PLAYBACK (With Control) ---
    window.playStorylinePlayback = function() {
        // If something is already playing, stop it first
        window.forceStopAudio();

        if (audioUrl) {
            currentAudioObj = new Audio(audioUrl);
            currentAudioObj.play();
            GetPlayer().SetVar("StatusMessage", "Playing...");
            
            currentAudioObj.onended = function() {
                 GetPlayer().SetVar("StatusMessage", "Finished");
            };
        } else {
            alert("No recording found.");
        }
    };

    // --- 5. FORCE STOP (The "Next" Button Function) ---
    window.forceStopAudio = function() {
        if (currentAudioObj) {
            currentAudioObj.pause();
            currentAudioObj.currentTime = 0; // Reset to start
            currentAudioObj = null; // Clear the object
            GetPlayer().SetVar("StatusMessage", "Stopped");
        }
    };
}
}

window.Script8 = function()
{
  window.forceStopAudio();
}

window.Script9 = function()
{
  window.stopStorylineRecording();
}

window.Script10 = function()
{
  window.stopStorylineRecording();
}

window.Script11 = function()
{
  window.playStorylinePlayback();
}

window.Script12 = function()
{
  window.startStorylineRecording();

}

window.Script13 = function()
{
  // Create and play a polished clapping sound
(function() {
  const applause = new Audio("https://cdn.pixabay.com/audio/2022/10/09/audio_93e2c14208.mp3");
  applause.volume = 0.6; // Set volume from 0.0 (mute) to 1.0 (full)
  applause.play().catch(function(error) {
    console.log("Audio play blocked or failed:", error);
  });
})();

}

};
