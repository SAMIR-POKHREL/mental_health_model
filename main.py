import joblib 
from fastapi import FastAPI
import pandas as pd
from schemas import StudentData,response_schema
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

app=FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)



# front end routes
@app.get('/',include_in_schema=False)
def home():
    return FileResponse("index.html")

@app.get('/style.css',include_in_schema=False)
def css():
    return FileResponse("style.css")
@app.get('/script.js',include_in_schema=False)
def js():
    return FileResponse("script.js")


    

model=joblib.load("mental_model.pkl")


top_countries=['Other', 'India', 'USA', 'Canada', 'Australia', 'UK', 'Germany',
       'Mexico', 'Turkey', 'France']
@app.post('/predict',response_model=response_schema)
def predict(data:StudentData):
    country_group=data.Country if data.Country in top_countries else "Other"
    
    input_row=pd.DataFrame([{
        "Age":data.Age,
        "Gender":data.Gender,
        "Country":data.Country,
        "Academic_Level":data.Academic_Level,
        "Most_Used_Platform":data.Most_Used_Platform,
        "Purpose_Of_Use":data.Purpose_Of_Use,
        "Avg_Daily_Usage_Hours":data.Avg_Daily_Usage_Hours,
        "Daily_Unlocks":data.Daily_Unlocks,
        "Study_Hours":data.Study_Hours,
        "Physical_Activity_Hours":data.Physical_Activity_Hours,
        "Sleep_Hours_Per_Night":data.Sleep_Hours_Per_Night,
        "Stress_Level":data.Stress_Level,
        "joined_Country":country_group
        
    }])

    prediction=round(model.predict(input_row)[0],2)
    return {
        "mental_score":prediction
    }