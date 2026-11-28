let students=[]; //กำหนดค่าเริ่มต้นให้กับอาร์เรย์ของนักศึกษา

function getStudentByID(std_id){
    for(let i=0; i<students.length; i++){
        if(student[i].stid == std_id){
            returnstudents[i];

        }
    }
    return -1; //เพื่อระบุว่าไม่มีข้อมูลนักศึกษาที่มีรหัส = std_id ที่ส่งมา
}
//ฟังก์ชันสำหรับเพิ่มนักศึกษาใหม่ new_std เข้าไปในรายการข้อมูล students
function addStudent(new_std){
    students.push(new_std);
}
function delStudentByID(std_id){

}