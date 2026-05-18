// ----------------------------------------------------------
// routines.js — Workout Routines Section Logic
// -----------------------------------------------------------
// This file will handle everything on the routines page:
//   - Creating a new routine (form + pop up modal)
//   - Adding exercises to a routine (strength or cardio)
//   - Loading and displaying routines from the database server
//   - Starting a workout from an existing routine
//   - Loading exercise history


// Wait until the full HTML page has loaded before running 
document.addEventListener('DOMContentLoaded', () => {

  // ---------------------------------------------------------
  // setupRoutinesForm 
  // Wires up the create routine button and pop ups
  
  //   - Open the modal by clicking "Create Routine"
  //   - Close it with the X button
  //   - Add exercises one by one
  //   - Submit the form to save the routine to the database
   // ---------------------------------------------------------
  function setupRoutinesForm() {
    
    const createBtn = document.getElementById('create-routine-btn');
    const modal = document.getElementById('create-routine-modal');
    const form = document.getElementById('create-routine-form');
    const closeBtn = document.getElementById('create-routine-close');
    const addExerciseBtn = document.getElementById('add-exercise-btn');
    const exercisesList = document.getElementById('routine-exercises');
    const msgEl = document.getElementById('create-routine-message');

    // This array will hold the exercises the user adds before submitting
    let routineExercises = [];

    // When the user clicks "Create Routine", open the pop up
    // Also reset the form and the exercise list so it's blank each time
    createBtn.addEventListener('click', () => {
      routineExercises = [];
      exercisesList.innerHTML = '<div class="empty-state">No exercises added yet. Add your first exercise below.</div>';
      form.reset();
      modal.showModal(); 
    });

    closeBtn.addEventListener('click', () => {
      modal.close();
    });

    // When "Add Exercise" is clicked, run the function that builds a new exercise row
    addExerciseBtn.addEventListener('click', () => {
      addExerciseToRoutine();
    });

    // Handle the form submission (creating the routine)
    form.addEventListener('submit', async (event) => {
      // Stop the browser from doing a default page reload on submit
      event.preventDefault();

      // Make sure our routineExercises array is up to date
      updateRoutineExercises();

      // Pull all the form field values into an object we can send to the server
      const formData = new FormData(form);
      const routineData = {
        name: formData.get('name').trim(),
        description: formData.get('description').trim(),
        difficulty: formData.get('difficulty'),
        // If estimated_time was left blank, store null instead of NaN
        estimated_time: formData.get('estimated_time') ? parseInt(formData.get('estimated_time')) : null,
        // Checkboxes work differently — formData.has() returns true if checked
        is_public: formData.has('is_public'),
        exercises: routineExercises
      };

      // Validation before sending anything to the server
      if (!routineData.name) {
        showMessage(msgEl, 'Please enter a routine name.', 'error');
        return;
      }

      if (!routineData.exercises.length) {
        showMessage(msgEl, 'Please add at least one exercise to the routine.', 'error');
        return;
      }

      // Send the routine data to our API
      try {
        const response = await fetch('/api/routines', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(routineData) // Convert JS object to JSON string so the server can read it
        });

        const data = await response.json();

        if (response.ok) {
          // Success - show a message, pop up closes abd reloads the routines list
          showMessage(msgEl, data.message, 'success');
          modal.close();
          loadWorkoutRoutines();
        } else {
          // Validation error returned from the database for example missing fields
          showMessage(msgEl, data.error || 'Failed to create routine.', 'error');
        }

      } catch (error) {
        // error making the request such as network error
        console.error('Create routine error:', error.message);
        showMessage(msgEl, 'Network error. Please try again.', 'error');
      }
    });

    // --------------------------------------------------------
    // addExerciseToRoutine
    // Builds a new exercise row in the UI and appends it to the list
    // Each row has a dropdown to pick the exercise
    // strength fields (sets/reps/rest) or cardio fields (duration/distance/calories)
    // dependant on what the user selects
    // --------------------------------------------------------
    function addExerciseToRoutine() {
      // Create a new div and fill it with the exercise form HTML, then append it to the exercises list
      const exerciseForm = document.createElement('div');
      exerciseForm.className = 'exercise-form-item';
      exerciseForm.innerHTML = `
        <div class="form-row">
          <div class="form-group">
            <label>Exercise</label>
            <select class="exercise-select" required>
              <option value="">Select exercise...</option>
            </select>
          </div>
          <div class="form-group exercise-type-indicator">
            <!-- This badge shows "Strength" or "Cardio" once an exercise is picked -->
            <span class="exercise-type-badge" style="display: none;"></span>
          </div>
          <!-- Strength fields — hidden by default, shown if it's a strength exercise -->
          <div class="strength-fields" style="display: none;">
            <div class="form-group">
              <label>Sets</label>
              <input type="number" class="sets-input" min="1" max="10" value="3" required>
            </div>
            <div class="form-group">
              <label>Reps</label>
              <input type="text" class="reps-input" placeholder="10" required>
            </div>
            <div class="form-group">
              <label>Rest (sec)</label>
              <input type="number" class="rest-input" min="0" value="90">
            </div>
          </div>
          <!-- Cardio fields — hidden by default, shown if it's a cardio exercise -->
          <div class="cardio-fields" style="display: none;">
            <div class="form-group">
              <label>Duration (min)</label>
              <input type="number" class="duration-input" min="1" placeholder="30">
            </div>
            <div class="form-group">
              <label>Distance (km)</label>
              <input type="number" class="distance-input" min="0" step="0.1" placeholder="5.0">
            </div>
            <div class="form-group">
              <label>Calories</label>
              <input type="number" class="calories-input" min="0" placeholder="300">
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-danger remove-exercise-btn">Remove</button>
        </div>
      `;

      // If the "no exercises" placeholder is showing, clear it before adding the real row
      if (exercisesList.querySelector('.empty-state')) {
        exercisesList.innerHTML = '';
      }

      exercisesList.appendChild(exerciseForm);

      // Fill the dropdown with exercises fetched from the our database 
      const select = exerciseForm.querySelector('.exercise-select');
      loadExerciseLibraryForSelect(select);

      // When the user picks an exercise from the dropdown,
      // show the right fields (strength or cardio) and update the data array
      select.addEventListener('change', () => {
        updateExerciseFields(exerciseForm, select.value);
        updateRoutineExercises();
      });

      // Remove this exercise row when the "Remove" button is clicked
      exerciseForm.querySelector('.remove-exercise-btn').addEventListener('click', () => {
        exerciseForm.remove();
        updateRoutineExercises();
        // If there are no more exercise rows, show the empty state message again
        if (exercisesList.children.length === 0) {
          exercisesList.innerHTML = '<div class="empty-state">No exercises added yet. Add your first exercise below.</div>';
        }
      });

      // Any time the user types into or changes a field, sync the exercises array with the current form values
      exerciseForm.addEventListener('input', updateRoutineExercises);
      exerciseForm.addEventListener('change', updateRoutineExercises);
    }

    // --------------------------------------------------------
    // updateExerciseFields
    // Shows the right input fields for the selected exercise
    // If the exercise name contains a cardio keyword, show cardio fields
    // Otherwise, show strength fields (sets/reps/rest).
    // --------------------------------------------------------
    function updateExerciseFields(exerciseForm, exerciseId) {
      const strengthFields = exerciseForm.querySelector('.strength-fields');
      const cardioFields = exerciseForm.querySelector('.cardio-fields');
      const typeBadge = exerciseForm.querySelector('.exercise-type-badge');

      // If no exercise is selected yet, hide everything
      if (!exerciseId) {
        strengthFields.style.display = 'none';
        cardioFields.style.display = 'none';
        typeBadge.style.display = 'none';
        return;
      }

      // Read the text of the selected option and check it against cardio keywords
      const select = exerciseForm.querySelector('.exercise-select');
      const selectedOption = select.options[select.selectedIndex];
      const exerciseName = selectedOption ? selectedOption.text.toLowerCase() : '';

      // If any of these words appear in the exercise name, it's treated as cardio - feel free to expand
      const cardioKeywords = ['run', 'running', 'cycle', 'cycling', 'swim', 'swimming', 'cardio', 'aerobic', 'elliptical', 'rowing', 'treadmill'];
      const isCardio = cardioKeywords.some(keyword => exerciseName.includes(keyword));

      if (isCardio) {
        // Show cardio fields, hide strength fields, update badge
        strengthFields.style.display = 'none';
        cardioFields.style.display = 'flex';
        typeBadge.textContent = 'Cardio';
        typeBadge.className = 'exercise-type-badge cardio';
        typeBadge.style.display = 'inline-block';
      } else {
        // Show strength fields, hide cardio fields, update badge
        strengthFields.style.display = 'flex';
        cardioFields.style.display = 'none';
        typeBadge.textContent = 'Strength';
        typeBadge.className = 'exercise-type-badge strength';
        typeBadge.style.display = 'inline-block';
      }
    }

    // --------------------------------------------------------
    // updateRoutineExercises
    // Reads through every exercise row in the list and rebuilds
    // the routineExercises array to match what's currently in the form

    // This should run whenever anything in the form changes so 
    // the array is always up to date with what's shown in the UI
    // --------------------------------------------------------
    function updateRoutineExercises() {
      routineExercises = Array.from(exercisesList.querySelectorAll('.exercise-form-item'))
        .map((item, index) => {
          const select = item.querySelector('.exercise-select');
          const selectedOption = select.options[select.selectedIndex];
          const exerciseId = selectedOption ? parseInt(selectedOption.value) : null;
          const exerciseName = selectedOption ? selectedOption.text.trim() : '';

          // Skip row if no exercise has been selected yet
          if (!exerciseName) {
            return null;
          }

          // Check if this exercise is cardio using the same keyword list
          const cardioKeywords = ['run', 'running', 'cycle', 'cycling', 'swim', 'swimming', 'cardio', 'aerobic', 'elliptical', 'rowing', 'treadmill'];
          const isCardio = cardioKeywords.some(keyword => exerciseName.toLowerCase().includes(keyword));

          if (isCardio) {
            // Read specific cardio inputs (duration, distance, calories) and 
            // return an object for this exercise
            const duration = item.querySelector('.duration-input');
            const distance = item.querySelector('.distance-input');
            const calories = item.querySelector('.calories-input');

            return {
              exercise_id: exerciseId,
              // If it's a custom exercise (no ID), store the name instead
              custom_exercise: exerciseId ? null : exerciseName,
              duration_mins: parseInt(duration.value) || null,
              distance_km: parseFloat(distance.value) || null,
              calories_burned: parseInt(calories.value) || null,
              order_position: index + 1 
              // store the order of exercises so we can save it to the database 
              // and show it in the right order when viewing the routine
            };
          } else {
            // Read specific strength inputs (sets, reps, rest) and 
            // return an object for this exercise
            const sets = item.querySelector('.sets-input');
            const reps = item.querySelector('.reps-input');
            const rest = item.querySelector('.rest-input');

            return {
              exercise_id: exerciseId,
              custom_exercise: exerciseId ? null : exerciseName,
              sets: parseInt(sets.value) || 3,
              reps: reps.value || '10',
              rest_seconds: parseInt(rest.value) || 90,
              order_position: index + 1
            };
          }
        })
        .filter(item => item !== null); // Remove any empty rows where no exercise was selected
    }

    // --------------------------------------------------------
    // loadExerciseLibraryForSelect
    // Fetches the full exercise library from the database and fills
    // the options of a given <select> dropdown with the results
    // --------------------------------------------------------
    async function loadExerciseLibraryForSelect(select) {
      try {
        const response = await fetch('/api/library/exercises');
        const exercises = await response.json();

        // Rebuild the dropdown options with the fetched exercises, 
        // the value is the exercise ID but the text shows the exercise name for the user to pick
        select.innerHTML = '<option value="">Select exercise...</option>' +
          exercises.map(ex => `<option value="${ex.id}">${ex.name}</option>`).join('');

      } catch (error) {
        console.error('Failed to load exercises for select:', error);
      }
    }
  }

  // --------------------------------------------------------
  // setupStartWorkoutModal
  // Wires up the start workout pop up
  // When the user submits, it collects edited exercise data
  // saves the workout to the database, then reloads the exercise history 
  // so the user can see their new workout entry right away in the exercise tab
   
  // This pop up is opened by viewRoutine() and lets the user tweak values
  // (like sets/reps or cardio duration) before saving the workout
  // ---------------------------------------------------------
  
  function setupStartWorkoutModal() {
    const modal = document.getElementById('start-workout-modal');
    const form = document.getElementById('start-workout-form');
    const closeBtn = document.getElementById('start-workout-close');
    const msgEl = document.getElementById('start-workout-message');


    closeBtn.addEventListener('click', () => {
      modal.close();
    });

    // Handle form submission - read the exercise data and POST it to the database
    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      // Get the routine ID from a hidden input field in the form
      const routineId = document.getElementById('routine-id-field').value;
      const exerciseItems = document.querySelectorAll('#start-routine-exercises .routine-exercise-item');
      const message = document.getElementById('start-workout-message');

      // Validation - make sure we have a routine ID and at least one exercise before trying to save
      if (!routineId || !exerciseItems.length) {
        if (message) message.textContent = 'No routine or exercises found.';
        return;
      }

      // Build an array of exercises with the edited values from the form
      // Similar to the structure used in the create routine form
      const workoutData = {
        routine_id: routineId,
        exercises: []
      };

      //
      exerciseItems.forEach((item, index) => {
        const exerciseName = item.querySelector('h4')?.textContent || 'Unknown';

        // If a duration input exists, we treat this as a cardio exercise
        const isCardio = item.querySelector('.duration-input') !== null;

        if (isCardio) {
          const duration = item.querySelector('.duration-input')?.value;
          const distance = item.querySelector('.distance-input')?.value;
          const calories = item.querySelector('.calories-input')?.value;
          const notes = item.querySelector('.notes-input')?.value;

          // Only add it if the user actually entered a duration (required for cardio)
          if (duration) {
            workoutData.exercises.push({
              exercise_name: exerciseName,
              activity_type: 'Cardio',
              duration_mins: parseInt(duration),
              distance_km: distance ? parseFloat(distance) : null,
              calories_burned: calories ? parseInt(calories) : null,
              notes: notes || null
            });
          }
        } else {
          const sets = item.querySelector('.sets-input')?.value;
          const reps = item.querySelector('.reps-input')?.value;
          const rest = item.querySelector('.rest-input')?.value;
          const notes = item.querySelector('.notes-input')?.value;

          // Only add it if sets and reps are filled in (both required for strength)
          if (sets && reps) {
            workoutData.exercises.push({
              exercise_name: exerciseName,
              activity_type: 'Strength',
              sets: parseInt(sets),
              reps: reps,
              rest_seconds: parseInt(rest) || 90,
              notes: notes || null
            });
          }
        }
      });

      // Validation - make sure the user has at least one valid exercise before sending to the database
      if (workoutData.exercises.length === 0) {
        if (message) message.textContent = 'No valid exercises to save.';
        return;
      }

      // POST the workout data to the database
      try {
        const response = await fetch('/api/routines/workout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(workoutData)
        });

        const data = await response.json();

        if (response.ok) {
          showMessage(msgEl, data.message || 'Workout saved successfully!', 'success');
          modal.close();
          // Reload exercise history and switch to the exercise tab so the user sees their new entry
          loadExerciseHistory();
          document.querySelector('[data-section="exercise"]').click();
        } else {
          showMessage(msgEl, data.error || 'Failed to save workout.', 'error');
        }
      } catch (error) {
        console.error('Save workout error:', error.message);
        showMessage(msgEl, 'Network error. Please try again.', 'error');
      }
    });
  }

  // --------------------------------------------------------
  // loadWorkoutRoutines
  // Fetches routines from the database 
  // Separates private and public routines into different sections
  
  // Private = routines the user created themselves
  // Public = Sample routines provided by the app and 
  // routines shared by other users in the community
  // --------------------------------------------------------
  async function loadWorkoutRoutines() {
    try {
      const response = await fetch('/api/routines/list');
      const routines = await response.json();

      const privateContainer = document.getElementById('private-routines-list');
      const publicContainer = document.getElementById('public-routines-list');

      // Split routines into two groups based on the is_public flag
      const privateRoutines = routines.filter(r => !r.is_public);
      const publicRoutines = routines.filter(r => r.is_public);

      // Load and display private routines into their container
      if (privateRoutines.length === 0) {
        privateContainer.innerHTML = '<div class="empty-state">No custom routines yet. Create your first workout routine!</div>';
      } else {
        // Build a card for each routine and join them into one HTML string
        privateContainer.innerHTML = privateRoutines.map(routine => `
          <div class="routine-card">
            <h4>${routine.name ? routine.name.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' '): 'Unnamed Routine'}</h4>
            <p>${routine.description ? routine.description.charAt(0).toUpperCase() + routine.description.slice(1) : 'No description'}</p>
            <div class="routine-meta">
              <span>Difficulty: ${routine.difficulty ? routine.difficulty.charAt(0).toUpperCase() + routine.difficulty.slice(1) : 'Not specified'}</span>
              <span>Exercises: ${routine.exercise_count || 0}</span>
              ${routine.estimated_time ? `<span>Workout Duration: ${routine.estimated_time} minutes</span>` : ''}
            </div>
            <div class="routine-actions">
              <button class="btn btn-sm" onclick="viewRoutine(${routine.id})">View</button>
              <button class="btn btn-sm btn-secondary" onclick="startRoutine(${routine.id})">Start Workout</button>
            </div>
          </div>
        `).join('');
      }

      // Load and display public routines into their container (same structure as private)
      if (publicRoutines.length === 0) {
        publicContainer.innerHTML = '<div class="empty-state">No public routines available.</div>';
      } else {
        publicContainer.innerHTML = publicRoutines.map(routine => `
          <div class="routine-card">
            <h4>${routine.name ? routine.name.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' '): 'Unnamed Routine'}</h4> 
            <p>${routine.description ? routine.description.charAt(0).toUpperCase() + routine.description.slice(1) : 'No description'}</p>
            <div class="routine-meta">
              <span>Difficulty: ${routine.difficulty ? routine.difficulty.charAt(0).toUpperCase() + routine.difficulty.slice(1) : 'Not specified'}</span>
              <span>Exercises: ${routine.exercise_count || 0}</span>
              ${routine.estimated_time ? `<span>Workout Duration: ${routine.estimated_time} minutes</span>` : ''}
            </div>
            <div class="routine-actions">
              <button class="btn btn-sm" onclick="viewRoutine(${routine.id})">View</button>
              <button class="btn btn-sm btn-secondary" onclick="startRoutine(${routine.id})">Start Workout</button>
            </div>
          </div>
        `).join('');
      }

    } catch (error) {
      // If the fetch fails, show an error in both containers
      console.error('Failed to load routines:', error);
      const privateContainer = document.getElementById('private-routines-list');
      const publicContainer  = document.getElementById('public-routines-list');
      if (privateContainer) {
        privateContainer.innerHTML =
          '<div class="empty-state">Failed to load routines.</div>';
      }
      if (publicContainer) {
        publicContainer.innerHTML =
          '<div class="empty-state">Failed to load routines.</div>';
      }
    }
  }

  // --------------------------------------------------------
  // normalizeCardioNotes
  // Cardio notes can be stored as a JSON string in the database
  // This function tries to parse them so we can read fields like
  // duration_mins, distance_km, and returns null if it fails
  // --------------------------------------------------------
  function normalizeCardioNotes(notes) {
    // Return null if notes is empty or not a string
    if (!notes || typeof notes !== 'string') {
      return null;
    }

    // Only try to parse it if it looks like a JSON object (starts with '{')
    if (notes.trim().startsWith('{')) {
      try {
        return JSON.parse(notes);
      } catch (error) {
        // If parsing fails, log the error but return null so the app don't break
        return null;
      }
    }

    return null;
  }

  // --------------------------------------------------------
  // populateStartWorkoutModal
  // Fills the "start workout" popup with the exercises from a routine
  // Each exercise gets editable fields so the user can adjust values
  // --------------------------------------------------------
  function populateStartWorkoutModal(routine, exercises) {
    const modal = document.getElementById('start-workout-modal');
    const title = document.getElementById('start-routine-name');
    const routineIdField = document.getElementById('routine-id-field');
    const exerciseList = document.getElementById('start-routine-exercises');
    const message = document.getElementById('start-workout-message');

    // Validation to make sure we have all the elements we need before trying to populate
    if (!modal || !title || !routineIdField || !exerciseList) {
      return;
    }

    // Set the modal title and store the routine ID in the hidden field
    title.textContent = routine.name || 'Routine';
    routineIdField.value = routine.id;
    message.textContent = '';

    exerciseList.innerHTML = ''; 

    if (!exercises || exercises.length === 0) {
      exerciseList.innerHTML = '<div class="empty-state">No exercises found for this routine.</div>';
      return;
    }

    // Build an editable row for each exercise
    exercises.forEach((exercise, index) => {
      // Try to parse cardio notes from JSON
      const cardioNotes = normalizeCardioNotes(exercise.notes);
      const exerciseName = exercise.exercise_name || exercise.custom_exercise || 'Custom exercise';

      // Decide if it's cardio: either the notes had cardio data, or the name matches keywords
      const isCardio = cardioNotes || /run|cycle|swim|walk|cardio|rowing|treadmill/i.test(exerciseName);

      const item = document.createElement('div');
      item.className = 'routine-exercise-item editable';

      // Populate different input fields depending on whether it's cardio or strength
      // Pre fill the fields with existing values from the database if available, 
      // otherwise use defaults or placeholders
      item.innerHTML = `
        <h4>${exerciseName}</h4>
        <div class="exercise-edit-fields">
          ${isCardio ? `
            <div class="form-row">
              <div class="form-group">
                <label>Duration (mins)</label>
                <input type="number" class="duration-input" min="1" value="${cardioNotes?.duration_mins || exercise.duration_mins || 30}" required>
              </div>
              <div class="form-group">
                <label>Distance (km)</label>
                <input type="number" class="distance-input" min="0" step="0.1" value="${cardioNotes?.distance_km || exercise.distance_km || ''}" placeholder="Optional">
              </div>
              <div class="form-group">
                <label>Calories</label>
                <input type="number" class="calories-input" min="0" value="${cardioNotes?.calories_burned || exercise.calories_burned || ''}" placeholder="Optional">
              </div>
            </div>
          ` : `
            <div class="form-row">
              <div class="form-group">
                <label>Sets</label>
                <input type="number" class="sets-input" min="1" max="10" value="${exercise.sets || 3}" required>
              </div>
              <div class="form-group">
                <label>Reps</label>
                <input type="text" class="reps-input" value="${exercise.reps || '10'}" required>
              </div>
              <div class="form-group">
                <label>Rest (sec)</label>
                <input type="number" class="rest-input" min="0" value="${exercise.rest_seconds || 90}">
              </div>
            </div>
          `}
          <div class="form-group">
            <label>Notes</label>
            <textarea class="notes-input" rows="2" placeholder="How did it feel?">${exercise.notes || ''}</textarea>
          </div>
        </div>
      `;
      exerciseList.appendChild(item);
    });
  }

  // --------------------------------------------------------
  // viewRoutine
  // Fetches a routine by ID from the database server and opens
  // the start workout pop up with the routine's exercises and details
  // Also used by startRoutine() below
  // --------------------------------------------------------
  async function viewRoutine(routineId) {
    try {
      const response = await fetch(`/api/routines/${routineId}`);
      const data = await response.json();

      if (response.ok && data.routine) {
        // Fill the pop up with this routine's data, then open it
        populateStartWorkoutModal(data.routine, data.exercises);
        const modal = document.getElementById('start-workout-modal');
        if (modal) {
          modal.showModal();
        }
      } else {
        console.error('Failed to open routine:', data.error || 'Unknown error');
      }
    } catch (error) {
      console.error('View routine error:', error.message);
    }
  }

  // --------------------------------------------------------
  // showMessage
  // A simple helper function to show a status message inside a given element.
  // --------------------------------------------------------
  function showMessage(element, message, type = 'info') {
    if (!element) {
      return; 
    }

    element.textContent = message;
    
    element.classList.remove('success', 'error', 'info');
    element.classList.add(type);
  }

  // --------------------------------------------------------
  // loadExerciseHistory
  // This function is called on page load and also after starting a workout,
  // to fetch the most recent exercise entries and show them in the history list
  // --------------------------------------------------------
  async function loadExerciseHistory() {
    const historyList = document.getElementById('exercise-history-list');
    if (!historyList) {
      return; // If the element isn't found, just exit the function
    }

    try {
      // Fetch up to 10 recent entries from the database
      const response = await fetch('/api/exercise/history?limit=10');
      if (!response.ok) {
        return;
      }

      const data = await response.json();
      const entries = data.entries || [];

      if (entries.length === 0) {
        historyList.innerHTML = '<li class="empty-state">No exercise recorded yet.</li>';
        return;
      }

      // Builds a list for each entry, only showing fields that have a value
      historyList.innerHTML = entries.map(entry => `
        <li class="history-item">
          <div class="history-main">
            <strong class="history-title">${entry.activity_name}</strong>
            <span class="history-type">${entry.activity_type}</span>
          </div>
          <div class="history-meta">
            ${entry.duration_mins ? `<span>${entry.duration_mins} mins</span>` : ''}
            ${entry.distance_km ? `<span>${entry.distance_km} km</span>` : ''}
            ${entry.calories_burned ? `<span>${entry.calories_burned} kcal</span>` : ''}
          </div>
        </li>
      `).join('');
    } catch (error) {
      console.error('Exercise history load error:', error.message);
    }
  }

  // startRoutine just opens a similar popup as viewRoutine
  // It's a separate function so button labels can say "Start Workout"
  // but it reuses the same viewRoutine function to fetch the routine data
  async function startRoutine(routineId) {
    await viewRoutine(routineId);
  }

  // These functions need to be accessible from HTML onclick attributes
  // (e.g. onclick="viewRoutine(5)"), so we attach them to window.
  window.loadWorkoutRoutines = loadWorkoutRoutines;
  window.viewRoutine = viewRoutine;
  window.startRoutine = startRoutine;

  // When the page loads, these functions will set up the form and load the routines
  setupRoutinesForm();
  setupStartWorkoutModal();
  loadWorkoutRoutines();

});