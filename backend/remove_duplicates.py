import json

# Read JSON file
with open('/Users/arjunprakashrao/Drive/projects/spaceHackathon_backend/nasa_space_biology_metadata.json', 'r') as file:
    data = json.load(file)

traversed_id = []
duplicates = []
new_json = []
for datum in data:
    id = datum['id']
    if id in traversed_id:
        duplicates.append(id)
    else:
        traversed_id.append(id)
        new_json.append(datum)

print(len(traversed_id))
print(len(duplicates))

with open("nasa_space_biology_metadata_new.json", "w") as f:
    json.dump(new_json, f, indent=4)

