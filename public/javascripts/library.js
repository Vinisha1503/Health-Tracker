// ------------------------------------------------------
// library.js — Exercise Library Section Logic
// ------------------------------------------------------
// Handles the loading and filtering of exercises in the library section,
// as well as selecting an exercise to pre fill the
// logging form with the correct cardio/strength mode
// ------------------------------------------------------

// Wait until the full HTML page has loaded before running 
document.addEventListener('DOMContentLoaded', () => {

  // Memory cache of exercises fetched from our db server
  // Reused by the filter logic and the logging form dropdown
  // to avoid extra fetches 
  let exerciseCache = [];

  // -------------------------------------------------------
  // loadExerciseLibrary
  // Fetches all exercises from the server, builds a card for
  // each one, and drops them into the library grid.
  // Also kicks off the filter setup and populates the
  // logging form dropdown once the data is ready.
  // -------------------------------------------------------
  async function loadExerciseLibrary() {
    try {
      const response = await fetch('/api/library/exercises');
      const exercises = await response.json();

      // Store the results so other functions can use them without extra fetches
      exerciseCache = exercises;

      const grid = document.getElementById('exercise-library-grid');
      grid.innerHTML = ''; // Clears any previous content before filling in

      // If the server returns nothing then show an empty state
      if (!Array.isArray(exercises) || exercises.length === 0) {
        grid.innerHTML = '<div class="empty-state">No exercises found.</div>';
        await loadExerciseSelectOptions();
        return;
      }

      // Create a card for each exercise and add it to the grid
      exercises.forEach(exercise => {
        const card = document.createElement('div');
        card.className = 'exercise-card';
        card.innerHTML = `
          <h4>${exercise.name}</h4>
          <div class="exercise-meta">
            <span class="muscle-group">${exercise.muscle_group}</span>
            <span class="equipment">${exercise.equipment || 'Bodyweight'}</span>
            <span class="difficulty ${exercise.difficulty}">${exercise.difficulty}</span>
          </div>
          <p class="exercise-instructions">${exercise.instructions || 'No instructions available.'}</p>
          <button type="button" class="btn btn-sm select-library-exercise">Use This Exercise</button>
        `;

        // When the user clicks "Use This Exercise", pre fill the logging form and switch to the right tab
        const button = card.querySelector('.select-library-exercise');
        button.addEventListener('click', () => selectExercise(exercise.id));
        grid.appendChild(card);
      });

      // Set up the search/filter inputs now that the cards are in the DOM
      setupLibraryFilters();

      // Make sure the exercise dropdown in the logging form is populated with the latest data
      await loadExerciseSelectOptions();

    } catch (error) {
      console.error('Failed to load exercise library:', error);
      document.getElementById('exercise-library-grid').innerHTML =
        '<div class="empty-state">Failed to load exercises.</div>';
    }
  }

  // -------------------------------------------------------
  // setupLibraryFilters
  // Attaches event listeners to the search box and the two
  // filter dropdowns (muscle group, equipment)

  // Each time any of them change, filterExercises() runs
  // and shows/hides cards based on the current values.
  // -------------------------------------------------------
  function setupLibraryFilters() {
    const searchInput = document.getElementById('library-search');
    const muscleFilter = document.getElementById('library-muscle-filter');
    const equipmentFilter = document.getElementById('library-equipment-filter');

    // -------------------------------------------------------
    // filterExercises
    // Reads the current filter values and hides any exercise
    // card/s that doesn't match all 3 criteria
    // -------------------------------------------------------
    function filterExercises() {
      const searchTerm = searchInput.value.toLowerCase();
      const muscleValue = muscleFilter.value;
      const equipmentValue = equipmentFilter.value;

      const cards = document.querySelectorAll('.exercise-card');
      cards.forEach(card => {
        // retrieve the relevant data from the card to compare against the filters
        const name = card.querySelector('h4').textContent.toLowerCase();
        const muscle = card.querySelector('.muscle-group').textContent;
        const equipment = card.querySelector('.equipment').textContent;

        const matchesSearch = name.includes(searchTerm);
        // If no filter is selected, treat it as "match anything"
        const matchesMuscle = !muscleValue || muscle === muscleValue;
        const matchesEquipment = !equipmentValue || equipment === equipmentValue;

        // Show the card/s only if it passes all three checks
        card.style.display = matchesSearch && matchesMuscle && matchesEquipment ? 'block' : 'none';
      });
    }

    searchInput.addEventListener('input', filterExercises);
    muscleFilter.addEventListener('change', filterExercises);
    equipmentFilter.addEventListener('change', filterExercises);
  }

  // -------------------------------------------------------
  // loadExerciseSelectOptions
  // Populates the exercise dropdown in the logging form with options
  // based on the current exercise library data we have in db memory
  // This runs after the library data is fetched from the server, and also
  // after it's added a new exercise to the library so the dropdown is always up to date
  // -------------------------------------------------------
  async function loadExerciseSelectOptions() {
    const select = document.getElementById('ex-exercise-select');
    if (!select) return; 

    // Reset with a default placeholder option first
    select.innerHTML = '<option value="">Select from library (optional)</option>';

    exerciseCache.forEach(exercise => {
      const option = document.createElement('option');
      option.value = exercise.id;
      option.textContent = exercise.name;
      select.appendChild(option);
    });
  }

  // -------------------------------------------------------
  // isCardioExercise
  // Checks whether an exercise should be treated as cardio
  // by scanning its name and muscle group for known keywords,
  // Returns true if it's cardio, false if it's strength
  // -------------------------------------------------------
  function isCardioExercise(exercise) {
    const lowerName = (exercise.name || '').toLowerCase();
    const lowerGroup = (exercise.muscle_group || '').toLowerCase();
    const cardioKeywords = ['run', 'running', 'cycle', 'cycling', 'swim', 'swimming', 'cardio', 'aerobic', 'elliptical', 'rowing', 'treadmill', 'walk', 'walking'];
    return cardioKeywords.some(keyword => lowerName.includes(keyword) || lowerGroup.includes(keyword));
  }

  // -------------------------------------------------------
  // selectExercise
  // Called when the user clicks "Use This Exercise" on a card
  // Switches the user to the exercise logging tab, pre fills
  // the name and dropdown, then toggles the form into the
  // right mode (cardio or strength) based on the exercise type
  // -------------------------------------------------------
  async function selectExercise(exerciseId) {

    // Try to find the exercise in the cache first to avoid an extra fetch
    let exercise = exerciseCache.find(ex => ex.id === exerciseId);
    if (!exercise) {
      // Not in cache — fetch it individually from the database server
      try {
        const response = await fetch(`/api/library/exercises/${exerciseId}`);
        exercise = await response.json();
      } catch (error) {
        console.error('Failed to load selected exercise:', error);
        return;
      }
    }

    // Switch to the exercise logging tab so the form is visible
    const targetTab = document.querySelector('.nav-btn[data-section="exercise"]');
    if (targetTab) targetTab.click();

    // Pre fill the form with the exercise data and switch to the right cardio/strength mode
    const activityType = document.getElementById('ex-type');
    const activityName = document.getElementById('ex-name');
    const exerciseSelect = document.getElementById('ex-exercise-select');
    const cardioTab = document.getElementById('toggle-cardio');
    const strengthTab = document.getElementById('toggle-strength');
    const cardioFields = document.getElementById('cardio-fields');
    const strengthFields = document.getElementById('strength-fields');

    // Reload the dropdown options so they're up to date before setting the value
    await loadExerciseSelectOptions();

    // Pre select this exercise in the dropdown
    if (exerciseSelect) {
      exerciseSelect.value = exercise.id;
    }

    // Fill in the activity name field
    if (activityName) {
      activityName.value = exercise.name;
    }

    const isCardio = isCardioExercise(exercise);

    // Try to match the exercise to an existing option in the activity type dropdown
    // If there's no match, fall back to 'Custom'
    if (activityType) {
      const matchingOption = Array.from(activityType.options).find(
        option => option.value.toLowerCase() === exercise.name.toLowerCase()
      );
      activityType.value = matchingOption ? matchingOption.value : 'Custom';
    }

    // Toggle the form into cardio or strength mode
    if (cardioTab && strengthTab && cardioFields && strengthFields) {
      if (isCardio) {
        cardioTab.classList.add('active');
        strengthTab.classList.remove('active');
        cardioFields.hidden = false;
        strengthFields.hidden = true;
      } else {
        strengthTab.classList.add('active');
        cardioTab.classList.remove('active');
        cardioFields.hidden = true;
        strengthFields.hidden = false;
      }
    }
  }

  // Make these available globally so other files can call them directly
  window.loadExerciseLibrary = loadExerciseLibrary;
  window.selectExercise = selectExercise;

  loadExerciseLibrary();

}); 