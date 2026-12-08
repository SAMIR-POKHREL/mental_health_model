from pydantic import BaseModel,Field
from typing import Literal
class StudentData(BaseModel):
    Age:int =Field(...,ge=10,le=100) # ... value must be provided
    Gender:Literal['Male','Female']
    Country:str
    Academic_Level:Literal['Undergraduate', 'Graduate', 'High School']
    Most_Used_Platform:Literal['Facebook', 'LinkedIn', 'Instagram', 'Snapchat', 'Twitter','YouTube', 'TikTok', 'LINE', 'KakaoTalk', 'VKontakte', 'WhatsApp','WeChat']

    Purpose_Of_Use:Literal['Networking', 'Education', 'Entertainment', 'News']
    Avg_Daily_Usage_Hours:float=Field(...,ge=0,le=24)
    Daily_Unlocks:int=Field(...,ge=0)
    Study_Hours:float=Field(...,ge=0,le=24)
    Physical_Activity_Hours:float=Field(...,ge=0,le=24)
    Sleep_Hours_Per_Night:float=Field(...,ge=0,le=24)
    Stress_Level:Literal['Medium', 'Low', 'Very High', 'High']


class response_schema(BaseModel):
    mental_score:float