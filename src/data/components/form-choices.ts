const people = [
  { id: 'u-104', name: 'Ana Silva', team: 'Platform' },
  { id: 'u-207', name: 'Andre Kim', team: 'Networking' },
  { id: 'u-312', name: 'Priya Raman', team: 'Design' },
  { id: 'u-416', name: 'Sam Lee', team: 'Research' },
];

/** The standalone lab uses auto-enhancement. The editor restores saved IDs manually. */
function peopleFields(prefix: 'lab' | 'project'): string {
  const project = prefix === 'project';
  const options = project ? [...people, { id: 'u-518', name: 'Lena Ohlsson', team: 'Marketing' }] : people;
  const suggestions = options.map(person => `<li class="sk-combobox__option" role="option" data-value="${person.id}" aria-selected="false">
          <span class="sk-combobox__option-label">${person.name}</span>
          <span class="sk-combobox__option-meta">${person.team}</span>
        </li>`).join('\n        ');

  return `    <div class="sk-field">
      <label class="sk-field__label" for="${prefix}-choice-owner">Owner</label>
      <p class="sk-field__hint" id="${prefix}-choice-owner-hint">Type a name and choose one person. Editing the name clears the choice.</p>
      <div class="sk-field__control sk-combobox">
        <input id="${prefix}-choice-owner" class="sk-input" type="text" role="combobox" ${project ? 'required data-sk-required-message="Choose an owner."' : 'data-sk-combobox data-sk-display-label'}
          autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="${prefix}-owner-list" aria-describedby="${prefix}-choice-owner-hint">
        <ul id="${prefix}-owner-list" class="sk-combobox__list" role="listbox" aria-label="Owner suggestions" hidden>
          ${suggestions}
        </ul>
      </div>
    </div>
    <div class="sk-field">
      <label class="sk-field__label" for="${prefix}-choice-reviewers">Reviewers${project ? ' <span class="sk-field__optional">Optional</span>' : ''}</label>
      <p class="sk-field__hint" id="${prefix}-choice-reviewers-hint">Type to find one or more people. Use × to remove a choice or Backspace in an empty field to remove the last.</p>
      <div class="sk-field__control sk-combobox sk-combobox--multi">
        <div class="sk-combobox__field">
          <input id="${prefix}-choice-reviewers" class="sk-input" type="text" role="combobox"${project ? '' : ' data-sk-combobox data-sk-multiple'}
            autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="${prefix}-reviewer-list" aria-describedby="${prefix}-choice-reviewers-hint">
        </div>
        <ul id="${prefix}-reviewer-list" class="sk-combobox__list" role="listbox" aria-label="Reviewer suggestions" aria-multiselectable="true" hidden>
          ${suggestions}
        </ul>
      </div>
    </div>`;
}

export const projectPeopleFields = peopleFields('project');

export const formChoicesExample = `<form id="lab-choices" class="sk-stack sk-stack--gap-16" aria-label="Practice assigning people">
  <p>Type part of a name to filter the list. Choose a match by clicking it or pressing ↓ then Enter. Only chosen IDs appear in this preview. Nothing is saved.</p>
  <div class="sk-field-row">
${peopleFields('lab')}
  </div>
  <div class="sk-stack sk-stack--gap-4" role="status" aria-atomic="true">
    <p>Owner ID <strong data-choice-result="ownerId">None</strong></p>
    <p>Reviewer IDs <strong data-choice-result="reviewerIds">None</strong></p>
  </div>
  <div class="sk-cluster"><button type="reset" class="sk-button sk-button--secondary">Reset choices</button></div>
</form>

<script>
// Search text has no field name. Only committed IDs enter the form data.
const choices = document.querySelector('#lab-choices');
if (choices) {
  choices.addEventListener('submit', event => event.preventDefault());
  choices.addEventListener('sk:combobox:change', event => {
    const name = event.target.hasAttribute('data-sk-multiple') ? 'reviewerIds' : 'ownerId';
    const result = choices.querySelector('[data-choice-result="' + name + '"]');
    const { values } = event.detail;
    result.textContent = values.join(', ') || 'None';
    for (const value of values) {
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = name;
      field.value = value;
      result.append(field);
    }
  });
}
</script>`;
