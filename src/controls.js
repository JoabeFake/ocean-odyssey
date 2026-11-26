var keys = {};

function setupControls() {
    window.addEventListener("keydown", function(event) {
        var key = event.key.toLowerCase();

        if (["w", "a", "s", "d"].includes(key)) {
            keys[key] = true;
            event.preventDefault();
        }
    });

    window.addEventListener("keyup", function(event) {
        var key = event.key.toLowerCase();
        keys[key] = false;
    });

    window.addEventListener("blur", function(){
        keys = {};
    })
}
